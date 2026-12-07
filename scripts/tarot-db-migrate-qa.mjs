import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
const dir=mkdtempSync(join(tmpdir(),'tarot-db-qa-')),file=join(dir,'qa.sqlite');
const env={...process.env,MAVVIX_TAROT_DB_PATH:file,MAVVIX_TAROT_LIVE:'enabled',TAROT_PUBLIC_ORIGIN:'http://127.0.0.1:31470',TAROT_ALLOW_EMPTY_DB:'0'};
function run(allow='0'){return spawnSync(process.execPath,['scripts/tarot-db-migrate.mjs'],{env:{...env,TAROT_ALLOW_EMPTY_DB:allow},encoding:'utf8',timeout:150000});}
function success(result){assert.equal(result.status,0,result.stderr+'\n'+result.stdout);}
try{
 assert.notEqual(run().status,0);assert.equal(readdirSync(dir).length,0);
 success(run('1'));
 const preflight=spawnSync(process.execPath,['scripts/tarot-db-migrate.mjs','--preflight'],{env,encoding:'utf8',timeout:15000});success(preflight);assert.equal(readdirSync(dir).filter(x=>x==='backups').length,0);
 let d=new DatabaseSync(file);
 const original=d.prepare('SELECT revision,document FROM tarot_config WHERE id=1').get();const config=JSON.parse(original.document);config.announcement.en='Owner edited announcement';config.products[0].price=12345;config.products.pop();d.prepare('UPDATE tarot_config SET revision=?,document=? WHERE id=1').run(Number(original.revision)+1,JSON.stringify(config));
 const before=d.prepare('SELECT revision,document FROM tarot_config WHERE id=1').get();
 d.prepare('INSERT INTO tarot_requests VALUES(?,?,?,?,?,?,?,?,?)').run('TE-O-1234567890123456','qa','qa','order','2026-01-01','2026-01-01','pending','qa',JSON.stringify({items:[],subtotal:0}));d.close();
 const firstRepeat=run();success(firstRepeat);assert.match(firstRepeat.stdout,/Backup method: (native SQLite online backup|SQLite VACUUM INTO)/);success(run());
 d=new DatabaseSync(file,{readOnly:true});assert.deepEqual(d.prepare('SELECT revision,document FROM tarot_config WHERE id=1').get(),before);assert.equal(d.prepare('SELECT count(*) AS n FROM tarot_requests').get().n,1);assert.equal(d.prepare('SELECT count(*) AS n FROM tarot_seed_history').get().n,2);assert.equal(d.prepare('SELECT count(*) AS n FROM tarot_schema_history').get().n,1);d.close();
 assert.equal(readdirSync(join(dir,'backups')).filter(x=>x.endsWith('.sqlite')).length,2);
 d=new DatabaseSync(file);d.prepare("DELETE FROM tarot_seed_history WHERE version='launch-catalog-v1'").run();d.close();assert.notEqual(run().status,0);
 console.log('PASS: explicit new store only, repeat migration/seed preserves owner edits/deletions/requests, verified backups, missing seed history refusal');
}finally{rmSync(dir,{recursive:true,force:true})}
