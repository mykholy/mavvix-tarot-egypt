import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {project,downgrade} from './tarot-role-downgrade.mjs';
test('legacy permissions are preserved without combining distinct section and slider rights',()=>{
 assert.deepEqual(project(JSON.stringify(['contentHomeRead','contentSlideRead','contentHomeTextEdit','contentSlideTextEdit','campaignRead'])),['contentHomeRead','contentHomeTextEdit']);
 assert.deepEqual(project(JSON.stringify(['contentHomeRead','contentHomeTextEdit','campaignRead'])),[]);
 assert.deepEqual(project(JSON.stringify(['contentSlideRead','contentSlideTextEdit'])),[]);
 assert.deepEqual(project(JSON.stringify(['campaignSectionRichEdit'])),[]);
 assert.deepEqual(project(JSON.stringify(['orderRead','financeRead','campaignRead'])),['orderRead','financeRead']);
});
test('targeted downgrade preserves unrelated writes, rejects stale plans, disables delegated credentials',()=>{
 const dir=mkdtempSync(join(tmpdir(),'lks-downgrade-')),path=join(dir,'test.sqlite');
 try{
  let db=new DatabaseSync(path);
  db.exec("CREATE TABLE tarot_staff_custom_roles(id TEXT PRIMARY KEY,permissions TEXT);CREATE TABLE tarot_staff(id TEXT PRIMARY KEY,active INTEGER,salt TEXT,password_hash TEXT,updated_at TEXT);CREATE TABLE tarot_staff_sessions(staff_id TEXT);CREATE TABLE tarot_staff_delegated_credentials(staff_id TEXT);CREATE TABLE tarot_admin_audit(actor_id TEXT,action TEXT,target TEXT,at TEXT);CREATE TABLE unrelated_orders(id TEXT);INSERT INTO tarot_admin_audit VALUES('system','systemSlidesPermissionsV1','custom-roles','yesterday');INSERT INTO tarot_staff VALUES('s',1,'old','old','yesterday');INSERT INTO tarot_staff_sessions VALUES('s');INSERT INTO tarot_staff_delegated_credentials VALUES('s');INSERT INTO unrelated_orders VALUES('order');");
  db.prepare('INSERT INTO tarot_staff_custom_roles VALUES(?,?)').run('r',JSON.stringify(['contentHomeRead','contentSlideRead','campaignRead']));db.close();
  const preview=downgrade(path);assert.equal(preview.applied,false);assert.equal(preview.roles.length,1);
  db=new DatabaseSync(path);assert.equal(db.prepare('SELECT active FROM tarot_staff').get().active,1);db.close();
  assert.throws(()=>downgrade(path,'0'.repeat(64)),/Plan changed/);assert.equal(downgrade(path,preview.plan).applied,true);
  db=new DatabaseSync(path);assert.equal(db.prepare('SELECT permissions FROM tarot_staff_custom_roles').get().permissions,'["contentHomeRead"]');assert.equal(db.prepare('SELECT active FROM tarot_staff').get().active,0);assert.notEqual(db.prepare('SELECT password_hash FROM tarot_staff').get().password_hash,'old');assert.equal(db.prepare('SELECT count(*) n FROM tarot_staff_sessions').get().n,0);assert.equal(db.prepare('SELECT count(*) n FROM unrelated_orders').get().n,1);db.close();
  assert.throws(()=>downgrade(path),/already been downgraded/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
