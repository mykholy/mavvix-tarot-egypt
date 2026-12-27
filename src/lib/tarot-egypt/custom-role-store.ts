import 'server-only';
import type {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {customCapabilitySchema,validCustomCapabilities,customRoleSnapshot,type CustomRole,type CustomRoleAction,type CustomCapability} from './custom-role-model';
import type {AdminActor} from './staff-model';

export function ensureCustomRoleTables(d:DatabaseSync){
 d.exec(`
 CREATE TABLE IF NOT EXISTS tarot_staff_custom_roles(id TEXT PRIMARY KEY,name TEXT NOT NULL COLLATE NOCASE UNIQUE,permissions TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tarot_staff_custom_assignments(staff_id TEXT PRIMARY KEY REFERENCES tarot_staff(id) ON DELETE CASCADE,role_id TEXT NOT NULL REFERENCES tarot_staff_custom_roles(id) ON DELETE RESTRICT);
 CREATE INDEX IF NOT EXISTS tarot_staff_custom_role_assignments ON tarot_staff_custom_assignments(role_id);
 CREATE TABLE IF NOT EXISTS tarot_staff_delegated_credentials(staff_id TEXT PRIMARY KEY REFERENCES tarot_staff(id) ON DELETE CASCADE,delegate_id TEXT,revoked INTEGER NOT NULL DEFAULT 0);
 `);
 // Existing delegated passwords without provenance cannot be safely attributed.
 const columns=new Set(d.prepare('PRAGMA table_info(tarot_staff_delegated_credentials)').all().map(row=>String(row.name)));
 if(!columns.has('delegate_id'))d.exec('ALTER TABLE tarot_staff_delegated_credentials ADD COLUMN delegate_id TEXT');
 if(!columns.has('revoked'))d.exec('ALTER TABLE tarot_staff_delegated_credentials ADD COLUMN revoked INTEGER NOT NULL DEFAULT 0');
 revokeDelegatedCredentials(d,null);
 // Combined home grants previously covered both sections and slides. Split only
 // the old basic rights, once. Advanced link/autoplay rights remain opt-in.
 const migration='systemSlidesPermissionsV1';
 if(!d.prepare('SELECT 1 FROM tarot_admin_audit WHERE actor_id=? AND action=?').get('system',migration)){
  const legacy:Partial<Record<CustomCapability,CustomCapability>>={contentHomeRead:'contentSlideRead',contentHomeCreate:'contentSlideCreate',contentHomeTextEdit:'contentSlideTextEdit',contentHomeMediaEdit:'contentSlideMediaEdit',contentHomePublish:'contentSlidePublish',contentHomeDelete:'contentSlideDelete',contentHomeReorder:'contentSlideReorder'};
  for(const row of d.prepare('SELECT id,name,permissions FROM tarot_staff_custom_roles').all()){
   const old=role(row);const next=[...new Set([...old.permissions,...old.permissions.flatMap(p=>legacy[p]?[legacy[p]!]:[])])];if(next.length===old.permissions.length||!validCustomCapabilities(next))continue;
   d.prepare('UPDATE tarot_staff_custom_roles SET permissions=? WHERE id=?').run(JSON.stringify(next),old.id);
   d.prepare('DELETE FROM tarot_staff_sessions WHERE staff_id IN (SELECT staff_id FROM tarot_staff_custom_assignments WHERE role_id=?)').run(old.id);
  }
  d.prepare('INSERT INTO tarot_admin_audit(actor_id,action,target,at) VALUES(?,?,?,?)').run('system',migration,'custom-roles',new Date().toISOString());
 }
}
function role(row:Record<string,unknown>):CustomRole{
 let permissions:CustomRole['permissions']=[];
 try{const parsed=customCapabilitySchema.array().safeParse(JSON.parse(String(row.permissions)));if(parsed.success&&validCustomCapabilities(parsed.data))permissions=parsed.data}catch{}
 return {id:String(row.id),name:String(row.name),permissions};
}
export function listCustomRoles(d:DatabaseSync):CustomRole[]{return d.prepare('SELECT id,name,permissions FROM tarot_staff_custom_roles ORDER BY name,id').all().map(role);}
export function validateSelectedRole(d:DatabaseSync,id:string,expectedRole?:string){
 const row=d.prepare('SELECT id,name,permissions FROM tarot_staff_custom_roles WHERE id=?').get(id);
 if(!row)return 'customRoleMissing' as const;
 if(expectedRole!==undefined&&customRoleSnapshot(role(row))!==expectedRole)return 'customRoleChanged' as const;
 return null;
}
export function readAssignedRole(d:DatabaseSync,staffId:string):CustomRole|null{
 const row=d.prepare('SELECT a.role_id AS id,r.name,r.permissions FROM tarot_staff_custom_assignments a LEFT JOIN tarot_staff_custom_roles r ON r.id=a.role_id WHERE a.staff_id=?').get(staffId);
 return row?role(row):null;
}
// A password known to a delegated administrator must not be usable with expanded privileges.
export function delegatedCredential(d:DatabaseSync,staffId:string,delegateId:string|null){
 if(delegateId)d.prepare('INSERT INTO tarot_staff_delegated_credentials(staff_id,delegate_id,revoked) VALUES(?,?,0) ON CONFLICT(staff_id) DO UPDATE SET delegate_id=excluded.delegate_id,revoked=0').run(staffId,delegateId);
 else d.prepare('DELETE FROM tarot_staff_delegated_credentials WHERE staff_id=?').run(staffId);
}
export function revokeDelegatedCredentials(d:DatabaseSync,delegateId:string|null){
 const rows=d.prepare('SELECT staff_id FROM tarot_staff_delegated_credentials WHERE delegate_id IS ? AND revoked=0').all(delegateId);
 const now=new Date().toISOString();
 for(const row of rows){
  const id=String(row.staff_id);
  d.prepare('UPDATE tarot_staff_delegated_credentials SET revoked=1 WHERE staff_id=?').run(id);
  d.prepare('UPDATE tarot_staff SET active=0,updated_at=? WHERE id=?').run(now,id);
  d.prepare('DELETE FROM tarot_staff_sessions WHERE staff_id=?').run(id);
  d.prepare('INSERT INTO tarot_admin_audit(actor_id,action,target,at) VALUES(?,?,?,?)').run('system','staffCredentialRevoked',id,now);
 }
}
export function needsCredentialHandoff(d:DatabaseSync,staffId:string,roleId:string|null){
 if(!d.prepare('SELECT 1 FROM tarot_staff_delegated_credentials WHERE staff_id=?').get(staffId))return false;
 if(!roleId)return true; // Restoring a legacy preset changes the authorization model.
 const previous=readAssignedRole(d,staffId),next=listCustomRoles(d).find(r=>r.id===roleId);
 return !previous||!next||next.permissions.some(p=>!previous.permissions.includes(p));
}
export function manageCustomRoles(d:DatabaseSync,a:CustomRoleAction,actor:AdminActor,audit:(action:string,target:string)=>void){
 if(actor.role!=='owner')return {error:'forbidden'};
 if(a.action==='staffRoleList')return {roles:d.prepare('SELECT id,name,permissions FROM tarot_staff_custom_roles ORDER BY name,id').all().map(role)};
 if(a.action==='staffRoleAssign'){
  if(!d.prepare('SELECT 1 FROM tarot_staff WHERE id=?').get(a.staffId))return {error:'notFound'};
  const previous=readAssignedRole(d,a.staffId);
  if(a.roleId){
   const error=validateSelectedRole(d,a.roleId,a.expectedRole);if(error)return {error};
   if(needsCredentialHandoff(d,a.staffId,a.roleId))return {error:'credentialHandoffRequired'};
   d.prepare('INSERT INTO tarot_staff_custom_assignments VALUES(?,?) ON CONFLICT(staff_id) DO UPDATE SET role_id=excluded.role_id').run(a.staffId,a.roleId);
  }else {if(needsCredentialHandoff(d,a.staffId,null))return {error:'credentialHandoffRequired'};d.prepare('DELETE FROM tarot_staff_custom_assignments WHERE staff_id=?').run(a.staffId);}
  if(previous?.id!==(a.roleId??undefined))revokeDelegatedCredentials(d,a.staffId);
  d.prepare('DELETE FROM tarot_staff_sessions WHERE staff_id=?').run(a.staffId);audit(a.action,a.staffId);return {ok:true};
 }
 if(a.action==='staffRoleCreate'){
  if(Number(d.prepare('SELECT count(*) n FROM tarot_staff_custom_roles').get()?.n)>=100)return {error:'roleLimit'};
  if(d.prepare('SELECT 1 FROM tarot_staff_custom_roles WHERE name=?').get(a.name))return {error:'duplicateRole'};
  const id=randomUUID();d.prepare('INSERT INTO tarot_staff_custom_roles VALUES(?,?,?)').run(id,a.name,JSON.stringify(a.permissions));audit(a.action,id);return {ok:true,id};
 }
 if(!d.prepare('SELECT 1 FROM tarot_staff_custom_roles WHERE id=?').get(a.id))return {error:'notFound'};
 if(a.action==='staffRoleDelete'){
  if(d.prepare('SELECT 1 FROM tarot_staff_custom_assignments WHERE role_id=?').get(a.id))return {error:'roleInUse'};
  d.prepare('DELETE FROM tarot_staff_custom_roles WHERE id=?').run(a.id);
 }else{
  if(d.prepare('SELECT 1 FROM tarot_staff_custom_roles WHERE name=? AND id!=?').get(a.name,a.id))return {error:'duplicateRole'};
  const previous=listCustomRoles(d).find(r=>r.id===a.id)!;
  if(a.permissions.some(p=>!previous.permissions.includes(p))&&d.prepare('SELECT 1 FROM tarot_staff_custom_assignments a JOIN tarot_staff_delegated_credentials c ON c.staff_id=a.staff_id WHERE a.role_id=? LIMIT 1').get(a.id))return {error:'credentialHandoffRequired'};
  if(previous.permissions.some(p=>!a.permissions.includes(p)))for(const row of d.prepare('SELECT staff_id FROM tarot_staff_custom_assignments WHERE role_id=?').all(a.id))revokeDelegatedCredentials(d,String(row.staff_id));
  d.prepare('UPDATE tarot_staff_custom_roles SET name=?,permissions=? WHERE id=?').run(a.name,JSON.stringify(a.permissions),a.id);
  d.prepare('DELETE FROM tarot_staff_sessions WHERE staff_id IN (SELECT staff_id FROM tarot_staff_custom_assignments WHERE role_id=?)').run(a.id);
 }
 audit(a.action,a.id);return {ok:true};
}
