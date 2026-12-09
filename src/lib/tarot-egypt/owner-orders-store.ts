import 'server-only';
import type {DatabaseSync,SQLInputValue} from 'node:sqlite';
import {normalizePhone,type LiveRecord,type OrderStatus} from './live-model';
import type {OrderListInput,OrderExportInput,OwnerOrderExport,OrderRow,OrderMetrics,OwnerOrderList,OwnerOrderDetail,PaymentState,DeliveryState} from './owner-orders-model';
const payment="CASE WHEN coalesce(json_extract(r.payload,'$.refundedAmount'),0)>0 THEN 'refunded' WHEN json_extract(r.payload,'$.paymentStatus')='verified' THEN 'verified' ELSE 'pending' END";
const delivery="coalesce((SELECT e.status FROM tarot_shipment_events e WHERE e.reference=r.reference ORDER BY e.id DESC LIMIT 1),'unrecorded')";
const total="json_extract(r.payload,'$.total')";
const columns="r.reference,r.created_at,r.status,json_extract(r.payload,'$.customer.name') name,json_extract(r.payload,'$.customer.phone') phone,json_extract(r.payload,'$.address.city') city,"+total+" total,"+payment+" payment,"+delivery+" delivery,coalesce((SELECT sum(json_extract(value,'$.quantity')) FROM json_each(r.payload,'$.items')),0) items";
const row=(v:Record<string,unknown>):OrderRow=>({reference:String(v.reference),createdAt:String(v.created_at),status:v.status as OrderStatus,name:String(v.name??''),phone:String(v.phone??''),city:String(v.city??''),total:typeof v.total==='number'?v.total:null,payment:v.payment as PaymentState,delivery:v.delivery as DeliveryState,items:Number(v.items)});
function cairoMidnight(day:string){
 const desired=Date.parse(day+'T00:00:00Z'),formatter=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 let instant=desired;for(let i=0;i<4;i++){const parts=Object.fromEntries(formatter.formatToParts(new Date(instant)).map(p=>[p.type,p.value]));const local=Date.parse(parts.year+'-'+parts.month+'-'+parts.day+'T'+parts.hour+':'+parts.minute+':'+parts.second+'Z');const delta=desired-local;if(!delta)break;instant+=delta}
 // Cairo can skip midnight at DST start; the first representable instant of the requested day is the boundary.
 for(let i=0;i<3;i++){const previous=instant-3600000;const p=Object.fromEntries(formatter.formatToParts(new Date(previous)).map(x=>[x.type,x.value]));if(p.year+'-'+p.month+'-'+p.day!==day)break;instant=previous}
 const p=Object.fromEntries(formatter.formatToParts(new Date(instant)).map(x=>[x.type,x.value]));if(p.year+'-'+p.month+'-'+p.day<day)instant+=3600000;
 return new Date(instant).toISOString();
}
function filters(a:OrderListInput|OrderExportInput){
 const clauses=["r.kind='order'"],args:SQLInputValue[]=[];
 if(a.query){const q=a.query.trim();clauses.push("(instr(lower(r.reference),lower(?))>0 OR instr(lower(coalesce(json_extract(r.payload,'$.customer.name'),'')),lower(?))>0 OR instr(coalesce(json_extract(r.payload,'$.customer.phone'),''),?)>0 OR instr(lower(coalesce(json_extract(r.payload,'$.customer.email'),'')),lower(?))>0)");args.push(q,q,/^[+\d٠-٩۰-۹\s()-]+$/.test(q)?normalizePhone(q)||q:q,q)}
 if(a.status){clauses.push("r.status=?");args.push(a.status)}
 if(a.payment){clauses.push("("+payment+")=?");args.push(a.payment)}
 if(a.delivery){clauses.push("("+delivery+")=?");args.push(a.delivery)}
 if(a.from){clauses.push('r.created_at>=?');args.push(cairoMidnight(a.from))}
 if(a.to){const next=new Date(Date.parse(a.to+'T00:00:00Z')+86400000).toISOString().slice(0,10);clauses.push('r.created_at<?');args.push(cairoMidnight(next))}
 const where=" FROM tarot_requests r WHERE "+clauses.join(" AND ");
 const order={newest:'r.created_at DESC,r.reference DESC',oldest:'r.created_at ASC,r.reference ASC',valueHigh:total+' IS NULL,'+total+' DESC,r.reference DESC',valueLow:total+' IS NULL,'+total+' ASC,r.reference ASC'}[a.sort??'newest'];
 return {where,args,order};
}
export function listOwnerOrders(d:DatabaseSync,a:OrderListInput):OwnerOrderList{
 const {where,args,order}=filters(a),size=a.size??25;
 const summary=d.prepare("SELECT count(*) total,coalesce(sum(r.status='pending'),0) pending,coalesce(sum(r.status='completed'),0) completed,coalesce(sum(r.status='cancelled'),0) cancelled,coalesce(sum(("+delivery+")='delivered'),0) delivered,coalesce(sum(("+delivery+")='returned'),0) returned,coalesce(sum(CASE WHEN r.status!='cancelled' AND ("+payment+")!='refunded' THEN coalesce("+total+",0) ELSE 0 END),0) value,coalesce(sum("+total+" IS NULL),0) unknown"+where).get(...args)!;
 const metrics=Object.fromEntries(Object.entries(summary).map(([k,v])=>[k,Number(v)])) as OrderMetrics;
 const pages=Math.max(1,Math.ceil(metrics.total/size)),page=Math.min(a.page??1,pages);
 return {rows:d.prepare("SELECT "+columns+where+" ORDER BY "+order+" LIMIT ? OFFSET ?").all(...args,size,(page-1)*size).map(row),page,pages,total:metrics.total,metrics};
}
export function exportOwnerOrders(d:DatabaseSync,a:OrderExportInput):OwnerOrderExport{const {where,args,order}=filters(a),limit=1000;const total=Number(d.prepare('SELECT count(*) n'+where).get(...args)?.n??0);return {total,limit,rows:d.prepare('SELECT '+columns+where+' ORDER BY '+order+' LIMIT ?').all(...args,limit).map(row).map(({reference,createdAt,status,payment,delivery,items,total})=>({reference,createdAt,status,payment,delivery,items,total}))}}
export function readOwnerOrder(d:DatabaseSync,reference:string):OwnerOrderDetail|{error:string}{
 const v=d.prepare("SELECT r.*, "+delivery+" delivery FROM tarot_requests r WHERE r.kind='order' AND r.reference=?").get(reference);if(!v)return {error:'notFound'};
 const record:LiveRecord={reference,kind:'order',status:v.status as OrderStatus,createdAt:String(v.created_at),updatedAt:String(v.updated_at),payload:JSON.parse(String(v.payload))};
 const where=" FROM tarot_requests r WHERE r.kind='order' AND r.phone_hash=?";
 const c=d.prepare("SELECT count(*) total,coalesce(sum(r.status='completed'),0) completed,coalesce(sum(r.status='cancelled'),0) cancelled,coalesce(sum(("+delivery+")='delivered'),0) delivered,coalesce(sum(("+delivery+")='returned'),0) returned,coalesce(sum(("+delivery+")='dispatched'),0) dispatched,coalesce(sum(("+delivery+")='unrecorded'),0) unrecorded,coalesce(sum(CASE WHEN ("+payment+")='verified' AND r.status!='cancelled' THEN coalesce("+total+",0) ELSE 0 END),0) verifiedValue"+where).get(v.phone_hash)!;
 const history=d.prepare("SELECT "+columns+where+" AND r.reference!=? ORDER BY r.created_at DESC,r.reference DESC LIMIT 50").all(v.phone_hash,reference).map(row);
 const campaign=d.prepare('SELECT source,medium,campaign FROM tarot_request_attribution WHERE reference=?').get(reference);
 return {record,delivery:v.delivery as DeliveryState,customer:{total:Number(c.total),completed:Number(c.completed),cancelled:Number(c.cancelled),delivered:Number(c.delivered),returned:Number(c.returned),dispatched:Number(c.dispatched),unrecorded:Number(c.unrecorded),verifiedValue:Number(c.verifiedValue),history},campaign:campaign?{source:String(campaign.source),medium:campaign.medium===null?null:String(campaign.medium),campaign:campaign.campaign===null?null:String(campaign.campaign)}:null};
}
