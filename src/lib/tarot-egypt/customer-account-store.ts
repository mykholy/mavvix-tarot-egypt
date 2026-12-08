import 'server-only';
import type {DatabaseSync} from 'node:sqlite';
import {randomBytes,randomUUID,scryptSync,timingSafeEqual,createHash} from 'node:crypto';
import {ensureNotificationTables,notificationFeed,markNotificationsRead} from './customer-notification-store';
import type {NotificationFeed} from './customer-notification-model';
import type {LoyaltySummary} from './loyalty-model';
import type {CustomerAccountAction} from './customer-account-model';
export const CUSTOMER_COOKIE='tarot_egypt_customer';
const hash=(v:string)=>createHash('sha256').update(v).digest('hex');
const pwHash=(v:string,salt:string)=>scryptSync(v,Buffer.from(salt,'hex'),64).toString('hex');
const equal=(a:string,b:string)=>a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
export function ensureCustomerTables(d:DatabaseSync){d.exec(`
 CREATE TABLE IF NOT EXISTS tarot_customer_accounts(id TEXT PRIMARY KEY,username TEXT UNIQUE NOT NULL,salt TEXT NOT NULL,password_hash TEXT NOT NULL,recovery_hash TEXT NOT NULL,created_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tarot_customer_sessions(token_hash TEXT PRIMARY KEY,account_id TEXT NOT NULL REFERENCES tarot_customer_accounts(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS tarot_customer_sessions_account ON tarot_customer_sessions(account_id);
 CREATE TABLE IF NOT EXISTS tarot_customer_requests(reference TEXT PRIMARY KEY REFERENCES tarot_requests(reference),account_id TEXT NOT NULL REFERENCES tarot_customer_accounts(id) ON DELETE CASCADE);
 CREATE INDEX IF NOT EXISTS tarot_customer_requests_account ON tarot_customer_requests(account_id);
 `);ensureNotificationTables(d);}
export function customerActor(d:DatabaseSync,token?:string){if(!token||!/^[a-f0-9]{64}$/.test(token))return null;const row=d.prepare('SELECT a.id,a.username FROM tarot_customer_sessions s JOIN tarot_customer_accounts a ON a.id=s.account_id WHERE s.token_hash=? AND s.expires_at>?').get(hash(token),Date.now());return row?{id:String(row.id),username:String(row.username)}:null;}
function session(d:DatabaseSync,id:string){d.prepare('DELETE FROM tarot_customer_sessions WHERE expires_at<=?').run(Date.now());const token=randomBytes(32).toString('hex');d.prepare('INSERT INTO tarot_customer_sessions VALUES(?,?,?)').run(hash(token),id,Date.now()+7*86400000);return token;}
export function customerAccount(d:DatabaseSync,a:CustomerAccountAction,token:string|undefined,loyalty:(id:string)=>LoyaltySummary):{error:string}|{ok:true;token?:string;recoveryCode?:string;username?:string;records?:object[];page?:number;pages?:number;total?:number;loyalty?:LoyaltySummary;notifications?:NotificationFeed;clear?:boolean}{
 const actor=customerActor(d,token);
 if(a.action==='customerLogout'){if(token&&/^[a-f0-9]{64}$/.test(token))d.prepare('DELETE FROM tarot_customer_sessions WHERE token_hash=?').run(hash(token));return {ok:true,clear:true};}
 if(a.action==='customerRegister'){
  if(actor)return {error:'accountActive'};
  if(Number(d.prepare('SELECT count(*) n FROM tarot_customer_accounts').get()?.n)>=20000)return {error:'accountLimit'};
  if(d.prepare('SELECT 1 FROM tarot_customer_accounts WHERE username=?').get(a.username))return {error:'usernameUnavailable'};
  const id=randomUUID(),salt=randomBytes(16).toString('hex'),recoveryCode=randomBytes(32).toString('hex');
  d.prepare('INSERT INTO tarot_customer_accounts VALUES(?,?,?,?,?,?)').run(id,a.username,salt,pwHash(a.password,salt),hash(recoveryCode),new Date().toISOString());
  return {ok:true,token:session(d,id),recoveryCode,username:a.username};
 }
 if(a.action==='customerLogin'||a.action==='customerReset'){
  if(actor)return {error:'accountActive'};
  const row=d.prepare('SELECT * FROM tarot_customer_accounts WHERE username=?').get(a.username);
  if(a.action==='customerLogin'){const candidate=pwHash(a.password,row?String(row.salt):'0'.repeat(32));if(!equal(candidate,row?String(row.password_hash):'0'.repeat(128))||!row)return {error:'credentials'};return {ok:true,token:session(d,String(row.id)),username:a.username};}
  if(!equal(hash(a.recoveryCode),row?String(row.recovery_hash):'0'.repeat(64))||!row)return {error:'credentials'};
  const id=String(row.id),salt=randomBytes(16).toString('hex'),recoveryCode=randomBytes(32).toString('hex');
  d.prepare('UPDATE tarot_customer_accounts SET salt=?,password_hash=?,recovery_hash=? WHERE id=?').run(salt,pwHash(a.password,salt),hash(recoveryCode),id);d.prepare('DELETE FROM tarot_customer_sessions WHERE account_id=?').run(id);return {ok:true,token:session(d,id),recoveryCode,username:a.username};
 }
 if(!actor)return {error:'unauthorized'};
 if(a.action==='customerNotifications')return {ok:true,notifications:notificationFeed(d,actor.id,a.page)};
 if(a.action==='customerNotificationsRead'){if(!markNotificationsRead(d,actor.id,a.through))return {error:'notFound'};return {ok:true,notifications:notificationFeed(d,actor.id)};}
 if(a.action==='customerDelete'){const row=d.prepare('SELECT salt,password_hash FROM tarot_customer_accounts WHERE id=?').get(actor.id)!;if(!equal(pwHash(a.password,String(row.salt)),String(row.password_hash)))return {error:'credentials'};d.prepare('DELETE FROM tarot_customer_accounts WHERE id=?').run(actor.id);return {ok:true,clear:true};}
 const total=Number(d.prepare('SELECT count(*) n FROM tarot_customer_requests WHERE account_id=?').get(actor.id)?.n),pages=Math.max(1,Math.ceil(total/12)),page=Math.min(a.page??1,pages);
 const records=d.prepare('SELECT r.reference,r.kind,r.status,r.created_at,r.updated_at,r.payload FROM tarot_customer_requests l JOIN tarot_requests r ON r.reference=l.reference WHERE l.account_id=? ORDER BY r.created_at DESC,r.reference DESC LIMIT 12 OFFSET ?').all(actor.id,(page-1)*12).map(row=>{const p=JSON.parse(String(row.payload));return {reference:String(row.reference),kind:String(row.kind),status:String(row.status),createdAt:String(row.created_at),updatedAt:String(row.updated_at),...(row.kind==='order'?{subtotal:p.subtotal,total:p.total,shipping:p.shipping,discount:p.discount??0,paymentStatus:p.paymentStatus??'pending',refundedAmount:p.refundedAmount??0}:{date:p.date,slot:p.slot})};});
 return {ok:true,username:actor.username,records,page,pages,total,loyalty:loyalty(actor.id)};
}
