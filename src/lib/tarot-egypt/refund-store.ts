import 'server-only';
import type {DatabaseSync} from 'node:sqlite';
import {actorCanCapability,type AdminActor} from './staff-model';
import {recordAudit} from './staff-store';
import {shipmentEvents} from './shipment-store';
import {reconcileLoyalty} from './loyalty-store';
import type {RefundView} from './refund-model';

export function ensureRefundTables(d:DatabaseSync){
 d.exec(`CREATE TABLE IF NOT EXISTS tarot_refunds(
 reference TEXT PRIMARY KEY REFERENCES tarot_requests(reference),
 amount INTEGER NOT NULL CHECK(amount>0),evidence TEXT NOT NULL,at TEXT NOT NULL
 );`);
}
export function refundView(d:DatabaseSync,reference:string):RefundView|{error:string}{
 const row=d.prepare("SELECT status,payload FROM tarot_requests WHERE reference=? AND kind='order'").get(reference);
 if(!row)return {error:'notFound'};
 const p=JSON.parse(String(row.payload)),total=Number.isSafeInteger(p.total)&&p.total>0?Number(p.total):null;
 const entry=d.prepare('SELECT amount,evidence,at FROM tarot_refunds WHERE reference=?').get(reference);
 const refund=entry?{amount:Number(entry.amount),evidence:String(entry.evidence),at:String(entry.at)}:null;
 const shipment=shipmentEvents(d,reference).at(-1)?.status;
 const reason=p.paymentStatus!=='verified'||total===null?'payment':!['confirmed','processing','shipped','completed'].includes(String(row.status))?'status':(p.needsShipping!==false&&(['shipped','completed'].includes(String(row.status))||shipment)&&shipment!=='returned')?'shipment':null;
 return {total,eligible:!refund&&reason===null,reason,refund};
}
export function recordRefund(d:DatabaseSync,reference:string,amount:number,evidence:string,actor:AdminActor){
 if(!actorCanCapability(actor,'refundRecord'))return {error:'forbidden'};
 const view=refundView(d,reference);if('error'in view)return view;
 if(view.refund)return view.refund.amount===amount&&view.refund.evidence===evidence?view:{error:'refundConflict'};
 if(!view.eligible)return {error:'refundUnavailable'};
 if(amount!==view.total)return {error:'refundConflict'};
 const row=d.prepare('SELECT payload FROM tarot_requests WHERE reference=?').get(reference)!;
 const at=new Date().toISOString(),payload={...JSON.parse(String(row.payload)),refundedAmount:amount};
 d.prepare('INSERT INTO tarot_refunds VALUES(?,?,?,?)').run(reference,amount,evidence,at);
 d.prepare('UPDATE tarot_requests SET payload=?,updated_at=? WHERE reference=?').run(JSON.stringify(payload),at,reference);
 reconcileLoyalty(d,reference,at);recordAudit(d,actor,'refund:recorded',reference);
 return refundView(d,reference);
}
