import 'server-only';
import type {DatabaseSync} from 'node:sqlite';
import {randomUUID,createHash} from 'node:crypto';
import type {LiveConfig} from './live-model';
import {actorCanCapability,reviewCapability,type AdminActor} from './staff-model';
import {recordAudit} from './staff-store';
import type {ReviewAction,Review,ModerationReview} from './review-model';
export function ensureReviewTables(d:DatabaseSync){d.exec(`
 CREATE TABLE IF NOT EXISTS tarot_product_reviews(id TEXT PRIMARY KEY,product_id TEXT NOT NULL,reference TEXT NOT NULL REFERENCES tarot_requests(reference),rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),body TEXT NOT NULL,status TEXT NOT NULL CHECK(status IN ('pending','approved','hidden')),created_at TEXT NOT NULL,updated_at TEXT NOT NULL,UNIQUE(reference,product_id));
 CREATE INDEX IF NOT EXISTS tarot_product_reviews_product ON tarot_product_reviews(product_id,status,created_at);
 CREATE INDEX IF NOT EXISTS tarot_product_reviews_moderation ON tarot_product_reviews(status,created_at);
 `);}
function review(row:Record<string,unknown>):Review{return {id:String(row.id),rating:Number(row.rating),body:String(row.body),createdAt:String(row.created_at),verifiedOrder:true};}
export function reviewAction(d:DatabaseSync,c:LiveConfig,a:ReviewAction,actor?:AdminActor){
 if(a.action==='reviewsRead'){
  if(!c.products.some(p=>p.id===a.productId&&p.visible))return {error:'notFound'};
  const stats=d.prepare("SELECT count(*) AS count,avg(rating) AS average FROM tarot_product_reviews WHERE product_id=? AND status='approved'").get(a.productId)!;
  const count=Number(stats.count),pages=Math.max(1,Math.ceil(count/12)),page=Math.min(a.page??1,pages);
  const items=d.prepare("SELECT id,rating,body,created_at FROM tarot_product_reviews WHERE product_id=? AND status='approved' ORDER BY created_at DESC,id LIMIT 12 OFFSET ?").all(a.productId,(page-1)*12).map(review);
  return {items,count,average:stats.average===null?null:Number(stats.average),page,pages};
 }
 if(a.action==='reviewSubmit'){
  if(!c.products.some(p=>p.id===a.productId&&p.visible))return {error:'reviewUnavailable'};
  const hash=createHash('sha256').update(a.phone).digest('hex');
  const order=d.prepare("SELECT payload FROM tarot_requests WHERE reference=? AND phone_hash=? AND kind='order' AND status='completed'").get(a.reference,hash);
  if(!order||!JSON.parse(String(order.payload)).items.some((x:{id:string})=>x.id===a.productId))return {error:'reviewUnavailable'};
  if(d.prepare('SELECT 1 FROM tarot_product_reviews WHERE reference=? AND product_id=?').get(a.reference,a.productId))return {error:'reviewUnavailable'};
  const now=new Date().toISOString(),id=randomUUID();
  d.prepare('INSERT INTO tarot_product_reviews VALUES(?,?,?,?,?,?,?,?)').run(id,a.productId,a.reference,a.rating,a.body,'pending',now,now);return {ok:true};
 }
 if(!actorCanCapability(actor,reviewCapability(a.action,'status'in a?a.status:undefined)))return {error:'forbidden'};
 if(a.action==='reviewsModerateList'){
  const count=Number(d.prepare('SELECT count(*) AS n FROM tarot_product_reviews WHERE status=?').get(a.status)?.n),pages=Math.max(1,Math.ceil(count/30)),page=Math.min(a.page??1,pages);
  const items:ModerationReview[]=d.prepare('SELECT id,product_id,rating,body,status,created_at,updated_at FROM tarot_product_reviews WHERE status=? ORDER BY created_at DESC,id LIMIT 30 OFFSET ?').all(a.status,(page-1)*30).map(x=>({...review(x),productId:String(x.product_id),status:x.status as ModerationReview['status'],updatedAt:String(x.updated_at)}));return {items,count,page,pages};
 }
 const existing=d.prepare('SELECT status FROM tarot_product_reviews WHERE id=?').get(a.id);if(!existing)return {error:'notFound'};
 d.prepare('UPDATE tarot_product_reviews SET status=?,updated_at=? WHERE id=?').run(a.status,new Date().toISOString(),a.id);recordAudit(d,actor,'review:'+a.status,a.id);return {ok:true};
}
