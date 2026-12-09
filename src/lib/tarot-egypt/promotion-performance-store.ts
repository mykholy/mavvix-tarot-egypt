import 'server-only';
import type {DatabaseSync} from 'node:sqlite';
import type {PromotionTotals,PromotionPerformance} from './promotion-performance-model';
const retained="r.status!='cancelled' AND coalesce(json_extract(r.payload,'$.refundedAmount'),0)=0";
const discount="coalesce(json_extract(r.payload,'$.discount'),0)";
const subtotal="coalesce(json_extract(r.payload,'$.subtotal'),0)";
const aggregate=`count(*) uses,coalesce(sum(r.status='cancelled'),0) cancelled,coalesce(sum(r.status!='cancelled' AND coalesce(json_extract(r.payload,'$.refundedAmount'),0)>0),0) refunded,coalesce(sum(${retained}),0) retained,coalesce(sum(${discount}),0) discount,coalesce(sum(CASE WHEN ${retained} THEN ${discount} ELSE 0 END),0) retainedDiscount,coalesce(sum(CASE WHEN ${retained} THEN ${subtotal} ELSE 0 END),0) retainedValue,coalesce(sum(CASE WHEN ${retained} AND json_extract(r.payload,'$.paymentStatus')='verified' THEN ${subtotal} ELSE 0 END),0) verifiedValue`;
const coupon="coalesce(json_extract(r.payload,'$.promotion.codeApplied'),0)";
const fromSql=" FROM tarot_promotion_uses u JOIN tarot_requests r ON r.reference=u.reference WHERE r.kind='order' AND r.created_at>=? AND r.created_at<?";
const totals=(r:Record<string,unknown>):PromotionTotals=>({uses:Number(r.uses),cancelled:Number(r.cancelled),refunded:Number(r.refunded),retained:Number(r.retained),discount:Number(r.discount),retainedDiscount:Number(r.retainedDiscount),retainedValue:Number(r.retainedValue),verifiedValue:Number(r.verifiedValue)});
export function promotionPerformance(d:DatabaseSync,from:string,to:string):PromotionPerformance{
 const all=d.prepare("SELECT "+aggregate+",coalesce(sum("+coupon+"),0) couponUses"+fromSql).get(from,to)!;
 // Select the latest name snapshot inside the same cohort; deleted/renamed rules remain reportable.
 const rows=d.prepare("SELECT u.promotion_id id,"+coupon+" coupon,"+aggregate+fromSql+" GROUP BY u.promotion_id,coupon ORDER BY uses DESC,id,coupon LIMIT 25").all(from,to).map(r=>{
 const latest=d.prepare("SELECT json_extract(r.payload,'$.promotion.name') name"+fromSql+" AND u.promotion_id=? AND "+coupon+"=? ORDER BY r.created_at DESC,r.reference DESC LIMIT 1").get(from,to,String(r.id),Number(r.coupon));
 let name={ar:'عرض سابق',en:'Historical offer'};try{const n=JSON.parse(String(latest?.name));if(typeof n?.ar==='string'&&typeof n?.en==='string')name={ar:n.ar,en:n.en}}catch{}
 return {id:String(r.id),name,coupon:!!r.coupon,...totals(r)}
 });
 return {totals:totals(all),couponUses:Number(all.couponUses),automaticUses:Number(all.uses)-Number(all.couponUses),rows,otherUses:Number(all.uses)-rows.reduce((n,r)=>n+r.uses,0)};
}
