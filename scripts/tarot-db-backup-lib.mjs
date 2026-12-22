import * as sqlite from 'node:sqlite';
import {createHash,randomUUID} from 'node:crypto';
import {createReadStream,existsSync,lstatSync,realpathSync,mkdirSync,openSync,closeSync,chmodSync,writeFileSync,readFileSync,copyFileSync,unlinkSync,constants} from 'node:fs';
import {dirname,basename,resolve,relative,isAbsolute,join} from 'node:path';
const {DatabaseSync}=sqlite;
export function privateDirectory(path){
 if(!isAbsolute(path))throw Error('Use an absolute directory path.');
 const resolved=resolve(path);
 const roots=[realpathSync(process.cwd()),'/home/forge/tarot-egypt.mavvix.com','/home/forge/lkspell.com','/home/forge/tarot-egypt-releases'];
 for(const root of roots){const rel=relative(root,resolved);if(rel===''||(!rel.startsWith('../')&&!isAbsolute(rel)))throw Error('Backup/restore directory must be outside application checkout and releases.')}
 mkdirSync(resolved,{recursive:true,mode:0o700});
 const info=lstatSync(resolved);if(!info.isDirectory()||info.isSymbolicLink()||realpathSync(resolved)!==resolved||(info.mode&0o077)!==0)throw Error('Directory must be canonical and private (0700), not a symlink.');
 return resolved;
}
function regular(path){if(!isAbsolute(path)||resolve(path)!==path||realpathSync(path)!==path)throw Error('Use a canonical absolute file path, not a symlink.');const s=lstatSync(path);if(!s.isFile()||s.isSymbolicLink()||s.size===0)throw Error('Expected a nonempty regular file.');return s;}
function standalone(path){const s=regular(path);if(s.mode&0o077)throw Error('Snapshot must be private (0600).');for(const suffix of ['-wal','-shm','-journal'])if(existsSync(path+suffix))throw Error('Snapshot has SQLite sidecars; refuse non-standalone input.');return s;}
export async function digest(path){const h=createHash('sha256');for await(const chunk of createReadStream(path))h.update(chunk);return h.digest('hex')}
export function verifySnapshot(path,{requireStandalone=true}={}){
 if(requireStandalone)standalone(path);else regular(path);
 const d=new DatabaseSync(path,{readOnly:true});try{
 const checks=d.prepare('PRAGMA integrity_check').all();if(checks.length!==1||Object.values(checks[0])[0]!=='ok')throw Error('SQLite integrity check failed.');
 if(d.prepare('PRAGMA foreign_key_check').all().length)throw Error('SQLite foreign key check failed.');
 const tables=d.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'tarot_%' ORDER BY name").all().map(x=>String(x.name));
 for(const name of ['tarot_config','tarot_requests','tarot_media','tarot_seed_history','tarot_schema_history'])if(!tables.includes(name))throw Error('Missing required Tarot table: '+name);
 const c=d.prepare('SELECT revision,document FROM tarot_config WHERE id=1').get();if(!c)throw Error('Missing Tarot configuration.');
 for(const version of ['editorial-catalog-v1','launch-catalog-v1'])if(!d.prepare('SELECT 1 FROM tarot_seed_history WHERE version=?').get(version))throw Error('Missing seed history.');
 if(!d.prepare("SELECT 1 FROM tarot_schema_history WHERE version='schema-v1'").get())throw Error('Missing schema history.');
 const counts=Object.fromEntries(tables.map(name=>[name,Number(d.prepare('SELECT count(*) n FROM "'+name.replaceAll('"','""')+'"').get().n)]));
 return {revision:Number(c.revision),configSha256:createHash('sha256').update(String(c.document)).digest('hex'),counts};
 }finally{d.close()}
}
function removeOwned(path){for(const suffix of ['','-wal','-shm','-journal'])try{unlinkSync(path+suffix)}catch(e){if(e.code!=='ENOENT')throw e}}
export async function createSnapshot(source,folder){
 regular(source);const dir=privateDirectory(folder);
 const path=join(dir,'tarot-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID()+'.sqlite'),manifest=path+'.manifest.json';
 closeSync(openSync(path,'wx',0o600));let ownManifest=false;
 try{
 const d=new DatabaseSync(source,{readOnly:true});try{if(typeof sqlite.backup==='function')await sqlite.backup(d,path);else d.prepare('VACUUM INTO ?').run(path)}finally{d.close()}
 chmodSync(path,0o600);
 // Normalize the copy only, never checkpoint or change the live source.
 const copy=new DatabaseSync(path);try{copy.exec('PRAGMA wal_checkpoint(TRUNCATE); PRAGMA journal_mode=DELETE;')}finally{copy.close()}
 const state=verifySnapshot(path),size=standalone(path).size,sha256=await digest(path);
 const record={version:1,createdAt:new Date().toISOString(),file:basename(path),bytes:size,sha256,state};
 const fd=openSync(manifest,'wx',0o600);ownManifest=true;try{writeFileSync(fd,JSON.stringify(record,null,2)+'\n')}finally{closeSync(fd)}
 return {path,manifest};
 }catch(e){removeOwned(path);if(ownManifest)unlinkSync(manifest);throw e}
}
export async function restoreDrill(snapshot,manifest,folder){
 const sourceInfo=standalone(snapshot),manifestInfo=regular(manifest);if(manifestInfo.mode&0o077||manifestInfo.size>1024*1024)throw Error('Manifest must be private and bounded.');
 const expected=JSON.parse(readFileSync(manifest,'utf8'));
 if(expected.version!==1||expected.file!==basename(snapshot)||expected.bytes!==sourceInfo.size||!/^[a-f0-9]{64}$/.test(expected.sha256)||!expected.state)throw Error('Invalid snapshot manifest.');
 if(await digest(snapshot)!==expected.sha256)throw Error('Snapshot checksum mismatch.');
 const dir=privateDirectory(folder),target=join(dir,'restore-drill-'+randomUUID()+'.sqlite');
 // Exclusive destination; never overwrite an existing database, even if the source is live.
 closeSync(openSync(target,'wx',0o600));
 try{copyFileSync(snapshot,target);chmodSync(target,0o600);if(await digest(target)!==expected.sha256)throw Error('Restored copy checksum mismatch.');
 const state=verifySnapshot(target);if(JSON.stringify(state)!==JSON.stringify(expected.state))throw Error('Restored copy state mismatch.');
 return {target,sha256:expected.sha256,tableCount:Object.keys(state.counts).length};
 }catch(e){removeOwned(target);throw e}
}
