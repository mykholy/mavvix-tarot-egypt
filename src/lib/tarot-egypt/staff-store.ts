import 'server-only';
import type {DatabaseSync} from 'node:sqlite';
import {randomBytes,randomUUID,scryptSync,timingSafeEqual,createHash} from 'node:crypto';
import type {AdminActor,StaffAccount,StaffAction,StaffRole} from './staff-model';
import type {LiveRecord,OrderStatus} from './live-model';
const digest=(s:string)=>createHash('sha256').update(s).digest('hex');
const passwordHash=(password:string,salt:string)=>scryptSync(password,Buffer.from(salt,'hex'),64).toString('hex');
const account=(row:Record<string,unknown>):StaffAccount=>({id:String(row.id),email:String(row.email),name:String(row.name),role:row.role as StaffRole,active:Number(row.active)===1,createdAt:String(row.created_at),updatedAt:String(row.updated_at)});
export function ensureStaffTables(d:DatabaseSync){d.exec(`
 CREATE TABLE IF NOT EXISTS tarot_staff(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,role TEXT NOT NULL CHECK(role IN ('orders','finance','support')),active INTEGER NOT NULL CHECK(active IN (0,1)),salt TEXT NOT NULL,password_hash TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tarot_staff_sessions(token_hash TEXT PRIMARY KEY,staff_id TEXT NOT NULL REFERENCES tarot_staff(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS tarot_staff_sessions_user ON tarot_staff_sessions(staff_id);
 CREATE TABLE IF NOT EXISTS tarot_admin_audit(id INTEGER PRIMARY KEY AUTOINCREMENT,actor_id TEXT NOT NULL,action TEXT NOT NULL,target TEXT NOT NULL,at TEXT NOT NULL);
 `);}
export function recordAudit(d:DatabaseSync,actor:AdminActor|undefined,action:string,target:string){if(actor)d.prepare('INSERT INTO tarot_admin_audit(actor_id,action,target,at) VALUES(?,?,?,?)').run(actor.id,action,target,new Date().toISOString());}
export function staffActor(d:DatabaseSync,token:string,ownerEmail:string):AdminActor|null{const row=d.prepare('SELECT u.id,u.email,u.name,u.role FROM tarot_staff_sessions s JOIN tarot_staff u ON u.id=s.staff_id WHERE s.token_hash=? AND s.expires_at>? AND u.active=1 AND u.email!=?').get(digest(token),Date.now(),ownerEmail);return row?{id:String(row.id),email:String(row.email),name:String(row.name),role:row.role as StaffRole}:null;}
export function staffLogin(d:DatabaseSync,email:string,password:string){const row=d.prepare('SELECT * FROM tarot_staff WHERE email=? AND active=1').get(email);const salt=row?String(row.salt):'0'.repeat(32);const candidate=Buffer.from(passwordHash(password,salt),'hex');const expected=Buffer.from(row?String(row.password_hash):'0'.repeat(128),'hex');if(!timingSafeEqual(candidate,expected)||!row)return null;d.prepare('DELETE FROM tarot_staff_sessions WHERE expires_at<=?').run(Date.now());const token=randomBytes(32).toString('hex');d.prepare('INSERT INTO tarot_staff_sessions VALUES(?,?,?)').run(digest(token),String(row.id),Date.now()+8*3600000);return token;}
export function staffLogout(d:DatabaseSync,token:string){d.prepare('DELETE FROM tarot_staff_sessions WHERE token_hash=?').run(digest(token));}
export function staffOrders(d:DatabaseSync,actor:AdminActor,page=1,query=''){
 const finance=actor.role==='finance';
 const where=finance?"WHERE kind='order' AND (?='' OR instr(lower(reference),lower(?))>0)":"WHERE kind='order' AND (?='' OR instr(lower(reference),lower(?))>0 OR instr(lower(json_extract(payload,'$.customer.name')),lower(?))>0 OR instr(json_extract(payload,'$.customer.phone'),?)>0)";
 const args=finance?[query,query]:[query,query,query,query];const total=Number(d.prepare('SELECT count(*) AS n FROM tarot_requests '+where).get(...args)?.n);const pages=Math.max(1,Math.ceil(total/30)),current=Math.min(page,pages);
 const records:LiveRecord[]=d.prepare('SELECT reference,kind,status,created_at,updated_at,payload FROM tarot_requests '+where+' ORDER BY created_at DESC,reference DESC LIMIT 30 OFFSET ?').all(...args,(current-1)*30).map(row=>{const p=JSON.parse(String(row.payload));return {reference:String(row.reference),kind:'order',status:row.status as OrderStatus,createdAt:String(row.created_at),updatedAt:String(row.updated_at),payload:finance?{subtotal:p.subtotal,shipping:p.shipping,total:p.total,paymentMethod:p.paymentMethod,paymentStatus:p.paymentStatus,paymentVerifiedAt:p.paymentVerifiedAt}:p};});
 return {records,page:current,pages,total};
}
export function staffAdmin(d:DatabaseSync,a:StaffAction,actor:AdminActor,ownerEmail:string){
 if(a.action==='staffRead')return staffOrders(d,actor,a.page,a.query);
 if(actor.role!=='owner')return {error:'forbidden'};
 if(a.action==='staffList')return {accounts:d.prepare('SELECT id,email,name,role,active,created_at,updated_at FROM tarot_staff ORDER BY created_at DESC').all().map(account)};
 if(a.action==='staffAudit')return {events:d.prepare('SELECT id,actor_id,action,target,at FROM tarot_admin_audit ORDER BY id DESC LIMIT 100').all().map(x=>({id:Number(x.id),actorId:String(x.actor_id),action:String(x.action),target:String(x.target),at:String(x.at)}))};
 const now=new Date().toISOString();
 if(a.action==='staffCreate'){
  if(a.email===ownerEmail||d.prepare('SELECT 1 FROM tarot_staff WHERE email=?').get(a.email))return {error:'duplicateAccount'};
  if(Number(d.prepare('SELECT count(*) AS n FROM tarot_staff').get()?.n)>=100)return {error:'staffLimit'};
  const id=randomUUID(),salt=randomBytes(16).toString('hex');d.prepare('INSERT INTO tarot_staff VALUES(?,?,?,?,?,?,?,?,?)').run(id,a.email,a.name,a.role,1,salt,passwordHash(a.password,salt),now,now);recordAudit(d,actor,'staffCreate',id);return {ok:true,id};
 }
 const row=d.prepare('SELECT * FROM tarot_staff WHERE id=?').get(a.id);if(!row)return {error:'notFound'};
 if(a.name===undefined&&a.role===undefined&&a.active===undefined&&a.password===undefined)return {error:'invalid'};
 const salt=a.password?randomBytes(16).toString('hex'):String(row.salt),hashed=a.password?passwordHash(a.password,salt):String(row.password_hash);
 d.prepare('UPDATE tarot_staff SET name=?,role=?,active=?,salt=?,password_hash=?,updated_at=? WHERE id=?').run(a.name??String(row.name),a.role??String(row.role),a.active===undefined?Number(row.active):Number(a.active),salt,hashed,now,a.id);
 if(a.password!==undefined||a.active!==undefined||a.role!==undefined)d.prepare('DELETE FROM tarot_staff_sessions WHERE staff_id=?').run(a.id);
 recordAudit(d,actor,'staffUpdate',a.id);return {ok:true};
}
