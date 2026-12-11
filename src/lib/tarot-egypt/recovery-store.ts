import 'server-only';
import type {DatabaseSync} from 'node:sqlite';
import {randomBytes,randomUUID,createHash} from 'node:crypto';
import type {LiveConfig} from './live-model';
import {actorCanCapability,type AdminActor} from './staff-model';
import {recordAudit} from './staff-store';
import type {RecoveryAction,RecoveryItems,RecoveryList} from './recovery-model';
const hash=(v:string)=>createHash('sha256').update(v).digest('hex');
const ttl=7*86400000;
const key=(items:RecoveryItems)=>JSON.stringify(items.map(x=>({id:x.id,variantId:x.variantId??'',quantity:x.quantity})).sort((a,b)=>(a.id+':'+a.variantId).localeCompare(b.id+':'+b.variantId)));
export function ensureRecoveryTables(d:DatabaseSync){d.exec(`
 CREATE TABLE IF NOT EXISTS tarot_saved_carts(id TEXT PRIMARY KEY,token_hash TEXT UNIQUE NOT NULL,items TEXT NOT NULL,phone TEXT,consented_at INTEGER,created_at INTEGER NOT NULL,expires_at INTEGER NOT NULL,contacted_at INTEGER,reference TEXT REFERENCES tarot_requests(reference));
 CREATE INDEX IF NOT EXISTS tarot_saved_carts_expires ON tarot_saved_carts(expires_at);
 `);}
export function completeRecovery(d:DatabaseSync,token:string|undefined,items:RecoveryItems,phone:string,reference:string){
 if(!token)return;
 const row=d.prepare('SELECT id,items,phone FROM tarot_saved_carts WHERE token_hash=? AND expires_at>? AND reference IS NULL').get(hash(token),Date.now());
 if(row&&(!row.phone||row.phone===phone)&&key(JSON.parse(String(row.items)))===key(items))d.prepare('UPDATE tarot_saved_carts SET reference=?,phone=NULL,consented_at=NULL WHERE id=?').run(reference,String(row.id));
}
export function recoveryAction(d:DatabaseSync,c:LiveConfig,a:RecoveryAction,actor:AdminActor|undefined,available:(items:RecoveryItems)=>boolean){
 const now=Date.now();
 if(a.action==='cartSave'){
  if(!c.cartRecovery?.enabled||a.contact&&!c.cartRecovery.allowContact)return {error:'recoveryDisabled'};
  if(!available(a.items))return {error:'stock'};
  d.prepare('DELETE FROM tarot_saved_carts WHERE expires_at<=?').run(now);
  if(Number(d.prepare('SELECT count(*) n FROM tarot_saved_carts').get()?.n)>=5000)return {error:'recoveryLimit'};
  const token=randomBytes(32).toString('hex'),id=randomUUID(),expiresAt=now+ttl;
  d.prepare('INSERT INTO tarot_saved_carts(id,token_hash,items,phone,consented_at,created_at,expires_at) VALUES(?,?,?,?,?,?,?)').run(id,hash(token),JSON.stringify(a.items),a.contact?.phone??null,a.contact?now:null,now,expiresAt);
  return {token,expiresAt};
 }
 if(a.action==='cartForget'){
  d.prepare('DELETE FROM tarot_saved_carts WHERE token_hash=?').run(hash(a.token));return {ok:true};
 }
 if(a.action==='cartRestore'){
  if(!c.cartRecovery?.enabled)return {error:'recoveryDisabled'};
  const row=d.prepare('SELECT items,expires_at FROM tarot_saved_carts WHERE token_hash=? AND expires_at>? AND reference IS NULL').get(hash(a.token),now);
  if(!row)return {error:'notFound'};
  const items=JSON.parse(String(row.items)) as RecoveryItems;
  if(!available(items))return {error:'stock'};
  return {items,expiresAt:Number(row.expires_at)};
 }
 if(!actorCanCapability(actor,a.action))return {error:'forbidden'};
 if(a.action==='cartRecoveryList'){
  const stats=d.prepare('SELECT count(*) total,coalesce(sum(reference IS NULL),0) saved,coalesce(sum(reference IS NOT NULL),0) converted,coalesce(sum(reference IS NULL AND phone IS NOT NULL AND contacted_at IS NULL),0) contactable FROM tarot_saved_carts WHERE expires_at>?').get(now)!;
  const total=Number(stats.total),pages=Math.max(1,Math.ceil(total/25)),page=Math.min(a.page??1,pages);
  const rows=d.prepare('SELECT id,items,phone,created_at,expires_at,contacted_at,reference FROM tarot_saved_carts WHERE expires_at>? ORDER BY created_at DESC,id LIMIT 25 OFFSET ?').all(now,(page-1)*25);
  const result:RecoveryList={total,page,pages,counts:{saved:Number(stats.saved),converted:Number(stats.converted),contactable:actorCanCapability(actor,'cartRecoveryContactRead')&&c.cartRecovery?.enabled&&c.cartRecovery.allowContact?Number(stats.contactable):0},items:rows.map(row=>({id:String(row.id),items:JSON.parse(String(row.items)),phone:actorCanCapability(actor,'cartRecoveryContactRead')&&c.cartRecovery?.enabled&&c.cartRecovery.allowContact&&!row.reference&&!row.contacted_at&&row.phone?String(row.phone):null,createdAt:Number(row.created_at),expiresAt:Number(row.expires_at),contactedAt:row.contacted_at===null?null:Number(row.contacted_at),status:row.reference?'converted':'saved',reference:row.reference?String(row.reference):null}))};
  return result;
 }
 if(a.action==='cartRecoveryPurge'){const removed=d.prepare('DELETE FROM tarot_saved_carts WHERE expires_at<=?').run(now);recordAudit(d,actor,a.action,'expired');return {ok:true,removed:Number(removed.changes)};}
 if(a.action==='cartRecoveryRemove'){d.prepare('DELETE FROM tarot_saved_carts WHERE id=?').run(a.id);recordAudit(d,actor,a.action,a.id);return {ok:true};}
 if(!c.cartRecovery?.enabled||!c.cartRecovery.allowContact)return {error:'recoveryDisabled'};
 const changed=d.prepare('UPDATE tarot_saved_carts SET contacted_at=?,phone=NULL,consented_at=NULL WHERE id=? AND reference IS NULL AND expires_at>? AND phone IS NOT NULL AND contacted_at IS NULL').run(now,a.id,now);
 if(!changed.changes)return {error:'notFound'};
 recordAudit(d,actor,a.action,a.id);return {ok:true};
}
