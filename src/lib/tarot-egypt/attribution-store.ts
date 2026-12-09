import 'server-only';
import type {DatabaseSync} from 'node:sqlite';
import {channelKeys,type ChannelKey,type Attribution,type AttributionBucket,type AttributionReport,type AttributionRow} from './attribution-model';
export function ensureAttributionTables(d:DatabaseSync){
 d.exec(`CREATE TABLE IF NOT EXISTS tarot_request_attribution(
 reference TEXT PRIMARY KEY REFERENCES tarot_requests(reference) ON DELETE CASCADE,
 source TEXT NOT NULL,medium TEXT,campaign TEXT
 );`);
}
export function saveAttribution(d:DatabaseSync,reference:string,a:Attribution){
 d.prepare('INSERT INTO tarot_request_attribution VALUES(?,?,?,?)').run(reference,a.source,a.medium??null,a.campaign??null);
}
const bucket=(r:Record<string,unknown>):AttributionBucket=>({orders:Number(r.orders??0),bookings:Number(r.bookings??0),value:Number(r.value??0)});
const zero=():AttributionBucket=>({orders:0,bookings:0,value:0});
const sum=(a:AttributionBucket,b:AttributionBucket)=>({orders:a.orders+b.orders,bookings:a.bookings+b.bookings,value:a.value+b.value});
export function attributionReport(d:DatabaseSync,from:string,to:string):AttributionReport{
 // Same creation-date and request-value semantics as the existing dashboard. Counts include cancelled requests.
 const aggregate="coalesce(sum(r.kind='order'),0) orders,coalesce(sum(r.kind='booking'),0) bookings,coalesce(sum(CASE WHEN r.status='cancelled' OR coalesce(json_extract(r.payload,'$.refundedAmount'),0)>0 THEN 0 WHEN r.kind='order' THEN coalesce(json_extract(r.payload,'$.subtotal'),0) ELSE coalesce(json_extract(r.payload,'$.price'),0) END),0) value";
 const base=" FROM tarot_requests r LEFT JOIN tarot_request_attribution a ON a.reference=r.reference WHERE r.created_at>=? AND r.created_at<?";
 const rows=d.prepare("SELECT a.source,a.medium,a.campaign,"+aggregate+base+" AND a.source IS NOT NULL GROUP BY a.source,a.medium,a.campaign ORDER BY orders+bookings DESC,a.source,a.medium,a.campaign LIMIT 20").all(from,to).map(r=>({source:String(r.source),medium:r.medium===null?null:String(r.medium),campaign:r.campaign===null?null:String(r.campaign),...bucket(r)})) satisfies AttributionRow[];
 const tagged=bucket(d.prepare("SELECT "+aggregate+base+" AND a.source IS NOT NULL").get(from,to)??{});
 const untagged=bucket(d.prepare("SELECT "+aggregate+base+" AND a.source IS NULL").get(from,to)??{});
 const channelCase="CASE WHEN a.source IN ('meta','facebook','fb','instagram','ig') THEN 'meta' WHEN a.source IN ('tiktok','tik-tok','tt') THEN 'tiktok' WHEN a.source IN ('snapchat','snap') THEN 'snapchat' WHEN a.source IN ('google','googleads','google-ads','youtube') THEN 'google' ELSE 'other' END";
 const channelRows=d.prepare("SELECT "+channelCase+" channel,"+aggregate+base+" AND a.source IS NOT NULL GROUP BY channel").all(from,to);
 const channels=channelKeys.map(channel=>({channel,...bucket(channelRows.find(row=>row.channel===channel)??{})}));
 const visible=rows.reduce<AttributionBucket>(sum,zero());
 return {channels,tagged,untagged,rows,other:{orders:tagged.orders-visible.orders,bookings:tagged.bookings-visible.bookings,value:tagged.value-visible.value}};
}
