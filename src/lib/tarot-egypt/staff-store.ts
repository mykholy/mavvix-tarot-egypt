import 'server-only';
import {bookingFilterSql,type BookingFilters} from './booking-filters';
import type {DatabaseSync} from 'node:sqlite';
import {randomBytes,randomUUID,scryptSync,timingSafeEqual,createHash} from 'node:crypto';
import {ensureCustomRoleTables,readAssignedRole,manageCustomRoles,validateSelectedRole,listCustomRoles,delegatedCredential,needsCredentialHandoff,revokeDelegatedCredentials} from './custom-role-store';
import {actorCanStaffAction,canManageStaffAccount,canDelegateStaffRole,actorCanCapability,actorCanReadOrders,actorCanReadCustomer,actorCanReadFinance,staffPermissionSchema,validPermissions,type AdminActor,type StaffAccount,type StaffAction,type StaffRole,type StaffPermission} from './staff-model';
import type {LiveRecord,OrderStatus} from './live-model';
const digest=(s:string)=>createHash('sha256').update(s).digest('hex');
const passwordHash=(password:string,salt:string)=>scryptSync(password,Buffer.from(salt,'hex'),64).toString('hex');
function readPermissions(d:DatabaseSync,id:string,role:StaffRole):StaffPermission[]|null{const row=d.prepare('SELECT permissions FROM tarot_staff_permissions WHERE staff_id=?').get(id);if(!row)return null;try{const parsed=staffPermissionSchema.array().safeParse(JSON.parse(String(row.permissions)));return parsed.success&&new Set(parsed.data).size===parsed.data.length&&validPermissions(role,parsed.data)?parsed.data:[];}catch{return [];}}
const account=(d:DatabaseSync,row:Record<string,unknown>):StaffAccount=>({id:String(row.id),email:String(row.email),name:String(row.name),role:row.role as StaffRole,permissions:readPermissions(d,String(row.id),row.role as StaffRole),customRole:readAssignedRole(d,String(row.id)),active:Number(row.active)===1,...(d.prepare('SELECT 1 FROM tarot_staff_delegated_credentials WHERE staff_id=? AND revoked=1').get(String(row.id))?{credentialResetRequired:true}:{}),createdAt:String(row.created_at),updatedAt:String(row.updated_at)});
export function ensureStaffTables(d:DatabaseSync){d.exec(`
 CREATE TABLE IF NOT EXISTS tarot_staff(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,role TEXT NOT NULL CHECK(role IN ('orders','finance','support')),active INTEGER NOT NULL CHECK(active IN (0,1)),salt TEXT NOT NULL,password_hash TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tarot_staff_permissions(staff_id TEXT PRIMARY KEY REFERENCES tarot_staff(id) ON DELETE CASCADE,permissions TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tarot_staff_sessions(token_hash TEXT PRIMARY KEY,staff_id TEXT NOT NULL REFERENCES tarot_staff(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS tarot_staff_sessions_user ON tarot_staff_sessions(staff_id);
 CREATE TABLE IF NOT EXISTS tarot_admin_audit(id INTEGER PRIMARY KEY AUTOINCREMENT,actor_id TEXT NOT NULL,action TEXT NOT NULL,target TEXT NOT NULL,at TEXT NOT NULL);
 `);ensureCustomRoleTables(d);}
export function recordAudit(d:DatabaseSync,actor:AdminActor|undefined,action:string,target:string){if(actor)d.prepare('INSERT INTO tarot_admin_audit(actor_id,action,target,at) VALUES(?,?,?,?)').run(actor.id,action,target,new Date().toISOString());}
export function staffActor(d:DatabaseSync,token:string,ownerEmail:string):AdminActor|null{const row=d.prepare('SELECT u.id,u.email,u.name,u.role FROM tarot_staff_sessions s JOIN tarot_staff u ON u.id=s.staff_id WHERE s.token_hash=? AND s.expires_at>? AND u.active=1 AND u.email!=? AND NOT EXISTS (SELECT 1 FROM tarot_staff_delegated_credentials c WHERE c.staff_id=u.id AND c.revoked=1)').get(digest(token),Date.now(),ownerEmail);return row?{id:String(row.id),email:String(row.email),name:String(row.name),role:row.role as StaffRole,permissions:readPermissions(d,String(row.id),row.role as StaffRole)??undefined,customRole:readAssignedRole(d,String(row.id))??undefined}:null;}
export function staffLogin(d:DatabaseSync,email:string,password:string){const row=d.prepare('SELECT * FROM tarot_staff WHERE email=? AND active=1 AND NOT EXISTS (SELECT 1 FROM tarot_staff_delegated_credentials c WHERE c.staff_id=tarot_staff.id AND c.revoked=1)').get(email);const salt=row?String(row.salt):'0'.repeat(32);const candidate=Buffer.from(passwordHash(password,salt),'hex');const expected=Buffer.from(row?String(row.password_hash):'0'.repeat(128),'hex');if(!timingSafeEqual(candidate,expected)||!row)return null;d.prepare('DELETE FROM tarot_staff_sessions WHERE expires_at<=?').run(Date.now());const token=randomBytes(32).toString('hex');d.prepare('INSERT INTO tarot_staff_sessions VALUES(?,?,?)').run(digest(token),String(row.id),Date.now()+8*3600000);return token;}
export function staffLogout(d:DatabaseSync,token:string){d.prepare('DELETE FROM tarot_staff_sessions WHERE token_hash=?').run(digest(token));}
export function staffOrders(d:DatabaseSync,actor:AdminActor,page=1,query=''){
 if(!actorCanReadOrders(actor))return {error:'forbidden'};
 const finance=!actorCanReadCustomer(actor);
 const where=finance?"WHERE kind='order' AND (?='' OR instr(lower(reference),lower(?))>0)":"WHERE kind='order' AND (?='' OR instr(lower(reference),lower(?))>0 OR instr(lower(json_extract(payload,'$.customer.name')),lower(?))>0 OR instr(json_extract(payload,'$.customer.phone'),?)>0)";
 const args=finance?[query,query]:[query,query,query,query];const total=Number(d.prepare('SELECT count(*) AS n FROM tarot_requests '+where).get(...args)?.n);const pages=Math.max(1,Math.ceil(total/30)),current=Math.min(page,pages);
 const records:LiveRecord[]=d.prepare('SELECT reference,kind,status,created_at,updated_at,payload FROM tarot_requests '+where+' ORDER BY created_at DESC,reference DESC LIMIT 30 OFFSET ?').all(...args,(current-1)*30).map(row=>{const p=JSON.parse(String(row.payload));return {reference:String(row.reference),kind:'order',status:row.status as OrderStatus,createdAt:String(row.created_at),updatedAt:String(row.updated_at),payload:actor.customRole?{...(typeof p.needsShipping==='boolean'?{needsShipping:p.needsShipping}:{}),subtotal:p.subtotal,shipping:p.shipping,total:p.total,discount:p.discount,items:p.items,...(actorCanReadCustomer(actor)?{customer:p.customer,address:p.address,delivery:p.delivery}:{}),...(actorCanReadFinance(actor)?{paymentMethod:p.paymentMethod,paymentStatus:p.paymentStatus,paymentVerifiedAt:p.paymentVerifiedAt,refundedAmount:p.refundedAmount}:{}),...(actorCanCapability(actor,'paymentProofRead')?{proofSubmitted:p.proofSubmitted===true}:{})}:finance?{...(typeof p.needsShipping==='boolean'?{needsShipping:p.needsShipping}:{}),subtotal:p.subtotal,shipping:p.shipping,total:p.total,paymentMethod:p.paymentMethod,paymentStatus:p.paymentStatus,paymentVerifiedAt:p.paymentVerifiedAt,refundedAmount:p.refundedAmount}:p};});
 return {records,page:current,pages,total};
}
export function staffBookings(d:DatabaseSync,actor:AdminActor,page=1,query='',filters:BookingFilters={}){
 if(!actorCanCapability(actor,'bookingRead'))return {error:'forbidden'};
 const customer=actorCanCapability(actor,'bookingCustomerRead');
 const criteria=bookingFilterSql(filters);
 const where=(customer?"WHERE kind='booking' AND (?='' OR instr(lower(reference),lower(?))>0 OR instr(lower(json_extract(payload,'$.customer.name')),lower(?))>0 OR instr(json_extract(payload,'$.customer.phone'),?)>0)":"WHERE kind='booking' AND (?='' OR instr(lower(reference),lower(?))>0)")+criteria.where;
 const args=[...(customer?[query,query,query,query]:[query,query]),...criteria.args];const total=Number(d.prepare('SELECT count(*) n FROM tarot_requests '+where).get(...args)?.n),pages=Math.max(1,Math.ceil(total/30)),current=Math.min(page,pages);
 const records:LiveRecord[]=d.prepare('SELECT reference,status,created_at,updated_at,payload FROM tarot_requests '+where+' ORDER BY '+criteria.order+' LIMIT 30 OFFSET ?').all(...args,(current-1)*30).map(row=>{const p=JSON.parse(String(row.payload));return {reference:String(row.reference),kind:'booking',status:row.status as OrderStatus,createdAt:String(row.created_at),updatedAt:String(row.updated_at),payload:{name:p.name,date:p.date,slot:p.slot,duration:p.duration,price:p.price,...(customer?{customer:p.customer}:{})}}});return {records,page:current,pages,total};
}
export function staffAdmin(d:DatabaseSync,a:StaffAction,actor:AdminActor,ownerEmail:string){
 if(a.action==='staffRead')return staffOrders(d,actor,a.page,a.query);
 if(a.action==='staffBookingRead')return staffBookings(d,actor,a.page,a.query,a);
 if(!actorCanStaffAction(actor,a))return {error:'forbidden'};
 if(actor.role!=='owner'){
  const accounts=d.prepare('SELECT id,email,name,role,active,created_at,updated_at FROM tarot_staff WHERE email!=? ORDER BY created_at DESC').all(ownerEmail).map(row=>account(d,row)).filter(target=>canManageStaffAccount(actor,target));
  const roles=listCustomRoles(d).filter(role=>canDelegateStaffRole(actor,role));
  if(a.action==='staffList')return {accounts};
  if(a.action==='staffRoleList')return {roles};
  if(a.action==='staffAudit'){const ids=[actor.id,...accounts.map(target=>target.id)],slots=ids.map(()=>'?').join(',');return {events:d.prepare(`SELECT id,actor_id,action,target,at FROM tarot_admin_audit WHERE actor_id IN (${slots}) AND target IN (${slots}) AND action IN ('staffCreate','staffRoleAssign','staffUpdate','staffPermissions') ORDER BY id DESC LIMIT 100`).all(...ids,...ids).map(x=>({id:Number(x.id),actorId:String(x.actor_id),action:String(x.action),target:String(x.target),at:String(x.at)}))};}
  if(a.action==='staffCreate'){if(!roles.some(r=>r.id===a.customRoleId))return {error:'forbidden'};}
  else if(a.action==='staffUpdate'){if(!accounts.some(target=>target.id===a.id))return {error:'forbidden'};}
  else if(a.action==='staffRoleAssign'){
   if(!accounts.some(target=>target.id===a.staffId)||!roles.some(r=>r.id===a.roleId))return {error:'forbidden'};
   const error=validateSelectedRole(d,a.roleId!,a.expectedRole);if(error)return {error};
   if(needsCredentialHandoff(d,a.staffId,a.roleId!))return {error:'credentialHandoffRequired'};
   d.prepare('UPDATE tarot_staff_custom_assignments SET role_id=? WHERE staff_id=?').run(a.roleId!,a.staffId);
   d.prepare('DELETE FROM tarot_staff_sessions WHERE staff_id=?').run(a.staffId);recordAudit(d,actor,a.action,a.staffId);return {ok:true};
  }else return {error:'forbidden'};
 }
 if(a.action==='staffRoleList'||a.action==='staffRoleCreate'||a.action==='staffRoleUpdate'||a.action==='staffRoleDelete'||a.action==='staffRoleAssign')return manageCustomRoles(d,a,actor,(action,target)=>recordAudit(d,actor,action,target));
 if(a.action==='staffList')return {accounts:d.prepare('SELECT id,email,name,role,active,created_at,updated_at FROM tarot_staff ORDER BY created_at DESC').all().map(row=>account(d,row))};
 if(a.action==='staffAudit')return {events:d.prepare('SELECT id,actor_id,action,target,at FROM tarot_admin_audit ORDER BY id DESC LIMIT 100').all().map(x=>({id:Number(x.id),actorId:String(x.actor_id),action:String(x.action),target:String(x.target),at:String(x.at)}))};
 const now=new Date().toISOString();
 if(a.action==='staffCreate'){
  if(a.permissions!==undefined&&!validPermissions(a.role,a.permissions))return {error:'invalidPermissions'};
  // Validate the selected role before inserting an account. manageStaff wraps both inserts in one transaction.
  if(a.customRoleId&&(a.role!=='support'||a.permissions!==undefined))return {error:'invalidPermissions'};
  if(a.customRoleId){const error=validateSelectedRole(d,a.customRoleId,a.expectedRole);if(error)return {error};}
  if(a.email===ownerEmail||d.prepare('SELECT 1 FROM tarot_staff WHERE email=?').get(a.email))return {error:'duplicateAccount'};
  if(Number(d.prepare('SELECT count(*) AS n FROM tarot_staff').get()?.n)>=100)return {error:'staffLimit'};
  const id=randomUUID(),salt=randomBytes(16).toString('hex');d.prepare('INSERT INTO tarot_staff VALUES(?,?,?,?,?,?,?,?,?)').run(id,a.email,a.name,a.role,1,salt,passwordHash(a.password,salt),now,now);if(a.permissions!==undefined)d.prepare('INSERT INTO tarot_staff_permissions VALUES(?,?)').run(id,JSON.stringify(a.permissions));delegatedCredential(d,id,actor.role==='owner'?null:actor.id);recordAudit(d,actor,'staffCreate',id);if(a.customRoleId){d.prepare('INSERT INTO tarot_staff_custom_assignments VALUES(?,?)').run(id,a.customRoleId);recordAudit(d,actor,'staffRoleAssign',id);}return {ok:true,id};
 }
 const row=d.prepare('SELECT * FROM tarot_staff WHERE id=?').get(a.id);if(!row)return {error:'notFound'};
 if(a.name===undefined&&a.role===undefined&&a.active===undefined&&a.password===undefined&&a.permissions===undefined)return {error:'invalid'};
 if(readAssignedRole(d,a.id)&&(a.role!==undefined||a.permissions!==undefined))return {error:'customRoleAssigned'};
 const marker=d.prepare('SELECT revoked FROM tarot_staff_delegated_credentials WHERE staff_id=?').get(a.id);
 if(marker&&a.password!==undefined&&passwordHash(a.password,String(row.salt))===String(row.password_hash))return {error:'credentialHandoffRequired'};
 if(Number(marker?.revoked)===1&&(a.password!==undefined&&actor.role!=='owner'||a.active===true&&(actor.role!=='owner'||a.password===undefined)))return {error:'credentialHandoffRequired'};
 const nextRole=a.role??row.role as StaffRole;
 if(a.permissions!=null&&!validPermissions(nextRole,a.permissions))return {error:'invalidPermissions'};
 // A role change must not inherit incompatible custom permissions. Default to least privilege until the owner explicitly chooses.
 const oldPermissions=readPermissions(d,a.id,row.role as StaffRole);
 const nextPermissions=a.permissions!==undefined?a.permissions:a.role!==undefined&&a.role!==row.role&&oldPermissions!==null?[]:oldPermissions;
 if(a.permissions!==undefined||a.role!==undefined&&a.role!==row.role){if(nextPermissions===null)d.prepare('DELETE FROM tarot_staff_permissions WHERE staff_id=?').run(a.id);else d.prepare('INSERT INTO tarot_staff_permissions VALUES(?,?) ON CONFLICT(staff_id) DO UPDATE SET permissions=excluded.permissions').run(a.id,JSON.stringify(nextPermissions));}
 const salt=a.password?randomBytes(16).toString('hex'):String(row.salt),hashed=a.password?passwordHash(a.password,salt):String(row.password_hash);
 d.prepare('UPDATE tarot_staff SET name=?,role=?,active=?,salt=?,password_hash=?,updated_at=? WHERE id=?').run(a.name??String(row.name),a.role??String(row.role),a.active===undefined?Number(row.active):Number(a.active),salt,hashed,now,a.id);
 if(a.password!==undefined)delegatedCredential(d,a.id,actor.role==='owner'?null:actor.id);
 if(a.active===false||a.role!==undefined&&a.role!==row.role||a.permissions!==undefined&&JSON.stringify(nextPermissions)!==JSON.stringify(oldPermissions))revokeDelegatedCredentials(d,a.id);
 if(a.password!==undefined||a.active!==undefined||a.role!==undefined||a.permissions!==undefined)d.prepare('DELETE FROM tarot_staff_sessions WHERE staff_id=?').run(a.id);
 recordAudit(d,actor,a.permissions!==undefined?'staffPermissions':'staffUpdate',a.id);return {ok:true};
}
