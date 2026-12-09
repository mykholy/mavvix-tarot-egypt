import 'server-only';
import type {DatabaseSync,SQLInputValue} from 'node:sqlite';
import {normalizePhone} from './live-model';
import type {CustomerDirectoryInput,CustomerDirectoryResult,CustomerDirectoryRow} from './customer-directory-model';
// A customer is a distinct normalized order-phone hash, not an authenticated account or verified person.
// Counts include all orders. Contact values come only from the latest order.
const base=`WITH ranked AS (
 SELECT r.*,row_number() OVER (PARTITION BY r.phone_hash ORDER BY r.created_at DESC,r.reference DESC) rn,
 coalesce((SELECT e.status FROM tarot_shipment_events e WHERE e.reference=r.reference ORDER BY e.id DESC LIMIT 1),'unrecorded') delivery
 FROM tarot_requests r WHERE r.kind='order'
), stats AS (
 SELECT phone_hash,count(*) orders,sum(status='completed') completed,sum(status='cancelled') cancelled,
 sum(delivery='delivered') delivered,sum(delivery='returned') returned,sum(delivery='dispatched') dispatched,sum(delivery='unrecorded') unrecorded,
 sum(CASE WHEN status!='cancelled' AND json_extract(payload,'$.paymentStatus')='verified' AND coalesce(json_extract(payload,'$.refundedAmount'),0)=0 THEN coalesce(json_extract(payload,'$.total'),0) ELSE 0 END) verifiedValue
 FROM ranked GROUP BY phone_hash
), customers AS (
 SELECT r.reference,r.created_at lastOrder,coalesce(json_extract(r.payload,'$.customer.name'),'') name,coalesce(json_extract(r.payload,'$.customer.phone'),'') phone,coalesce(json_extract(r.payload,'$.customer.email'),'') email,coalesce(json_extract(r.payload,'$.address.city'),'') city,coalesce(t.tag,'standard') tag,
 s.orders,s.completed,s.cancelled,s.delivered,s.returned,s.dispatched,s.unrecorded,s.verifiedValue
 FROM ranked r JOIN stats s ON s.phone_hash=r.phone_hash LEFT JOIN tarot_customer_tags t ON t.phone_hash=r.phone_hash WHERE r.rn=1
)`;
export function customerDirectory(d:DatabaseSync,a:CustomerDirectoryInput):CustomerDirectoryResult{
 const clauses:string[]=[],args:SQLInputValue[]=[];
 if(a.query){const q=a.query;clauses.push("(instr(lower(name),lower(?))>0 OR instr(phone,?)>0 OR instr(lower(email),lower(?))>0 OR instr(lower(reference),lower(?))>0)");args.push(q,/^[+\d٠-٩۰-۹\s()-]+$/.test(q)?normalizePhone(q)||q:q,q,q)}
 if(a.tag){clauses.push('tag=?');args.push(a.tag)}
 if(a.segment)clauses.push({repeat:'orders>1',single:'orders=1',returned:'returned>0',delivered:'delivered>0'}[a.segment]);
 const where=' FROM customers'+(clauses.length?' WHERE '+clauses.join(' AND '):'');
 const summary=d.prepare(base+' SELECT count(*) customers,coalesce(sum(orders>1),0) repeat,coalesce(sum(delivered),0) delivered,coalesce(sum(returned),0) returned,coalesce(sum(verifiedValue),0) verifiedValue'+where).get(...args)!;
 const metrics={customers:Number(summary.customers),repeat:Number(summary.repeat),delivered:Number(summary.delivered),returned:Number(summary.returned),verifiedValue:Number(summary.verifiedValue)},size=a.size??25,pages=Math.max(1,Math.ceil(metrics.customers/size)),page=Math.min(a.page??1,pages);
 const sort={recent:'lastOrder DESC,reference DESC',orders:'orders DESC,lastOrder DESC,reference DESC',value:'verifiedValue DESC,lastOrder DESC,reference DESC'}[a.sort??'recent'];
 const rows=d.prepare(base+' SELECT *'+where+' ORDER BY '+sort+' LIMIT ? OFFSET ?').all(...args,size,(page-1)*size).map(x=>({reference:String(x.reference),name:String(x.name),phone:String(x.phone),email:String(x.email),city:String(x.city),tag:x.tag as CustomerDirectoryRow['tag'],lastOrder:String(x.lastOrder),orders:Number(x.orders),completed:Number(x.completed),cancelled:Number(x.cancelled),delivered:Number(x.delivered),returned:Number(x.returned),dispatched:Number(x.dispatched),unrecorded:Number(x.unrecorded),verifiedValue:Number(x.verifiedValue)}));
 return {rows,total:metrics.customers,page,pages,metrics};
}
