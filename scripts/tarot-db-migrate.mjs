import * as sqlite from 'node:sqlite';
const {DatabaseSync}=sqlite;
import {createHash,randomUUID} from 'node:crypto';
import {existsSync,statSync,mkdirSync,chmodSync,realpathSync,openSync,closeSync} from 'node:fs';
import {dirname,isAbsolute,resolve,relative,join} from 'node:path';
import {createServer} from 'node:net';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as sleep} from 'node:timers/promises';
import nextEnv from '@next/env';
process.umask(0o077);
nextEnv.loadEnvConfig(process.cwd(),false);
const seeds=['editorial-catalog-v1','launch-catalog-v1'];
const database=process.env.MAVVIX_TAROT_DB_PATH;
const fail=message=>{throw Error(message)};
if(!database||!isAbsolute(database))fail('Set MAVVIX_TAROT_DB_PATH to an absolute persistent SQLite path.');
const file=resolve(database);
const forbidden=[process.cwd(),'/home/forge/tarot-egypt.mavvix.com','/home/forge/lkspell.com','/home/forge/tarot-egypt-releases'];
function outside(path){for(const root of forbidden){const rel=relative(root,path);if(rel===''||!rel.startsWith('../')&&!isAbsolute(rel))fail('Database must be outside the application checkout and releases.');}}
outside(file);
if(process.env.MAVVIX_TAROT_LIVE==='disabled')fail('The application must be enabled for migration.');
if(!existsSync('.next/BUILD_ID'))fail('Run npm run build before db:migrate.');
const [major,minor]=process.versions.node.split('.').map(Number);
if(major!==22||minor<13)fail('Node 22.13+ required for SQLite.');
const existing=existsSync(file);
if(!existing&&process.env.TAROT_ALLOW_EMPTY_DB!=='1')fail('Database missing. Restore the real database; allow initialization only for an intentionally new store.');
if(existing&&(!statSync(file).isFile()||statSync(file).size===0))fail('Existing database is empty or not a regular file; inspect manually.');
mkdirSync(dirname(file),{recursive:true,mode:0o700});
outside(resolve(realpathSync(dirname(file)),file.split('/').pop()));if(existing)outside(realpathSync(file));
const origin=process.env.TAROT_PUBLIC_ORIGIN;let url;try{url=new URL(origin??'')}catch{fail('Set TAROT_PUBLIC_ORIGIN.');}if(url.origin!==origin||!(url.protocol==='https:'||url.protocol==='http:'&&['127.0.0.1','localhost'].includes(url.hostname)))fail('TAROT_PUBLIC_ORIGIN must be an HTTPS origin without a trailing slash (loopback HTTP only for tests).');
const table=(d,name)=>!!d.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(name);
const count=(d,name)=>Number(d.prepare('SELECT count(*) AS n FROM "'+name+'"').get().n);
function integrity(d){const result=d.prepare('PRAGMA integrity_check').all();if(result.length!==1||Object.values(result[0])[0]!=='ok')fail('SQLite integrity check failed.');if(d.prepare('PRAGMA foreign_key_check').all().length)fail('SQLite foreign key check failed.');}
function snapshot(d){
 for(const name of ['tarot_config','tarot_requests','tarot_media','tarot_seed_history'])if(!table(d,name))fail('Not an initialized Tarot Egypt database: '+name);
 const config=d.prepare('SELECT revision,document FROM tarot_config WHERE id=1').get();if(!config)fail('Missing Tarot Egypt configuration.');
 for(const version of seeds)if(!d.prepare('SELECT 1 FROM tarot_seed_history WHERE version=?').get(version))fail('Legacy seed history incomplete. Review and migrate a copy manually; refusing to reseed existing customer data.');
 const protectedTables=['tarot_requests','tarot_payment_proofs','tarot_media','tarot_order_notes','tarot_customer_tags','tarot_staff','tarot_product_reviews','tarot_promotion_uses','tarot_media_folders','tarot_media_metadata','tarot_media_archive','tarot_status_history','tarot_shipment_events','tarot_refunds','tarot_request_attribution','tarot_saved_carts','tarot_staff_permissions','tarot_staff_custom_roles','tarot_staff_custom_assignments','tarot_customer_accounts','tarot_customer_requests','tarot_customer_notification_reads','tarot_loyalty_awards'];
 const counts=Object.fromEntries(protectedTables.filter(name=>table(d,name)).map(name=>[name,count(d,name)]));
 return {revision:Number(config.revision),digest:createHash('sha256').update(String(config.document)).digest('hex'),counts};
}
if(process.argv.includes('--preflight')){if(existing){const d=new DatabaseSync(file,{readOnly:true});try{snapshot(d)}finally{d.close()}}console.log('Database preflight passed.');process.exit(0);}
let before=null;
if(existing){
 const source=new DatabaseSync(file,{readOnly:true});
 try{
  integrity(source);before=snapshot(source);
  const folder=join(dirname(file),'backups');mkdirSync(folder,{recursive:true,mode:0o700});chmodSync(folder,0o700);
  const destination=join(folder,'pre-migrate-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID()+'.sqlite');
  closeSync(openSync(destination,'wx',0o600));
  if(typeof sqlite.backup==='function'){
   await sqlite.backup(source,destination);
   console.log('Backup method: native SQLite online backup');
  }else{
   // SQLite VACUUM INTO creates a transactionally consistent snapshot, including committed WAL data.
   // The source is read-only and destination was exclusively created as an empty mode-0600 file.
   source.prepare('VACUUM INTO ?').run(destination);
   console.log('Backup method: SQLite VACUUM INTO (Node 22.13/22.14 compatibility)');
  }
  chmodSync(destination,0o600);
  const saved=new DatabaseSync(destination,{readOnly:true});try{integrity(saved);const copy=snapshot(saved);if(JSON.stringify(copy)!==JSON.stringify(before))fail('Backup differs from pre-migration state. Stop all writers and retry.');}finally{saved.close();}
  console.log('Verified backup: '+destination);
 }finally{source.close();}
}
const socket=createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');const port=socket.address().port;await new Promise((res,rej)=>socket.close(err=>err?rej(err):res()));
const child=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',String(port)],{env:{...process.env,NODE_ENV:'production',MAVVIX_TAROT_DB_PATH:file},stdio:['ignore','pipe','pipe']});
let log='',exit=null;for(const stream of [child.stdout,child.stderr])stream.on('data',b=>{log=(log+b).slice(-3000)});child.on('exit',code=>{exit=code??-1});child.on('error',()=>{exit=-1});
try{
 let ok=false;
 for(let attempt=0;attempt<100;attempt++){
  if(exit!==null)fail('Migration worker exited before readiness.');
  try{const res=await fetch('http://127.0.0.1:'+port+'/en/tarot-egypt',{signal:AbortSignal.timeout(3000)});if(res.ok){await res.text();ok=true;break}}catch{}
  await sleep(500);
 }
 if(!ok)fail('Migration worker did not become ready. Check application build and database permissions.');
 const d=new DatabaseSync(file,{readOnly:true});
 try{
  integrity(d);const after=snapshot(d);
  if(!table(d,'tarot_schema_history')||!d.prepare("SELECT 1 FROM tarot_schema_history WHERE version='schema-v1'").get())fail('Schema migration ledger missing.');
  if(before&&(before.revision!==after.revision||before.digest!==after.digest||Object.entries(before.counts).some(([name,n])=>after.counts[name]!==n)))fail('Existing configuration or protected row counts changed; inspect backup and logs before starting production.');
  console.log('Migration and seed verification passed. '+(before?'Existing config and protected row counts preserved.':'New store initialized once.'));
 }finally{d.close();}
}finally{
 if(child.exitCode===null&&child.signalCode===null){const done=once(child,'exit');child.kill('SIGTERM');const kill=setTimeout(()=>child.kill('SIGKILL'),5000);try{await done}finally{clearTimeout(kill)}}
}
