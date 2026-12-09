import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync,writeFileSync,readFileSync,chmodSync,symlinkSync,readdirSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createSnapshot,restoreDrill,digest} from './tarot-db-backup-lib.mjs';
process.umask(0o077);
const root=mkdtempSync(join(tmpdir(),'tarot-backup-qa-')),source=join(root,'live.sqlite'),backups=join(root,'backups'),drills=join(root,'drills');
let d;
try{
 d=new DatabaseSync(source);d.exec("PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0; CREATE TABLE tarot_config(id INTEGER PRIMARY KEY, revision INTEGER, document TEXT); CREATE TABLE tarot_requests(reference TEXT PRIMARY KEY, payload TEXT); CREATE TABLE tarot_media(id TEXT PRIMARY KEY, bytes BLOB); CREATE TABLE tarot_seed_history(version TEXT PRIMARY KEY); CREATE TABLE tarot_schema_history(version TEXT PRIMARY KEY); INSERT INTO tarot_config VALUES(1,3,'{\"owner\":true}'); INSERT INTO tarot_seed_history VALUES('editorial-catalog-v1'),('launch-catalog-v1'); INSERT INTO tarot_schema_history VALUES('schema-v1'); INSERT INTO tarot_requests VALUES('QA','private synthetic order'); INSERT INTO tarot_media VALUES('QA',x'010203');");
 // Keep the writer open: committed data exists in WAL rather than the main database alone.
 const backup=await createSnapshot(source,backups);assert.equal(statSync(backup.path).mode&0o777,0o600);assert.equal(statSync(backup.manifest).mode&0o777,0o600);
 const originalDigest=await digest(backup.path);
 const restored=await restoreDrill(backup.path,backup.manifest,drills);assert.equal(restored.sha256,originalDigest);assert.equal(statSync(restored.target).mode&0o777,0o600);
 const restoredDb=new DatabaseSync(restored.target,{readOnly:true});try{assert.equal(restoredDb.prepare('SELECT payload FROM tarot_requests').get().payload,'private synthetic order');assert.deepEqual([...restoredDb.prepare('SELECT bytes FROM tarot_media').get().bytes],[1,2,3]);assert.equal(restoredDb.prepare('SELECT revision FROM tarot_config').get().revision,3)}finally{restoredDb.close()}
 d.exec("INSERT INTO tarot_requests VALUES('NEW','new live order')");assert.equal(d.prepare('SELECT count(*) n FROM tarot_requests').get().n,2);assert.equal(await digest(backup.path),originalDigest);
 const manifest=JSON.parse(readFileSync(backup.manifest,'utf8'));manifest.sha256='0'.repeat(64);const invalid=join(backups,'invalid.json');writeFileSync(invalid,JSON.stringify(manifest),{mode:0o600});await assert.rejects(restoreDrill(backup.path,invalid,drills),/checksum mismatch/);
 const alias=join(root,'alias');symlinkSync(backups,alias);await assert.rejects(createSnapshot(source,alias),/canonical and private/);
 chmodSync(backups,0o755);await assert.rejects(createSnapshot(source,backups),/canonical and private/);chmodSync(backups,0o700);
 assert.equal(readdirSync(drills).filter(x=>x.endsWith('.sqlite')).length,1);
 console.log('PASS: committed WAL snapshot, media bytes and configuration preserved, checksum and isolated restore, live writes unaffected, tampered manifest and unsafe directories rejected.');
}finally{d?.close();rmSync(root,{recursive:true,force:true})}
