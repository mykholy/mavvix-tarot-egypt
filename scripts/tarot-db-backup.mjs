import nextEnv from '@next/env';
import {createSnapshot,restoreDrill} from './tarot-db-backup-lib.mjs';
process.umask(0o077);
nextEnv.loadEnvConfig(process.cwd(),false);
const [action,...args]=process.argv.slice(2);
try{
 if(action==='backup'&&args.length===1){const source=process.env.MAVVIX_TAROT_DB_PATH;if(!source)throw Error('Set MAVVIX_TAROT_DB_PATH.');const result=await createSnapshot(source,args[0]);console.log('Verified snapshot: '+result.path+'\nManifest: '+result.manifest)}
 else if(action==='restore-drill'&&args.length===3){const result=await restoreDrill(...args);console.log('Verified isolated restore: '+result.target+'\nSHA256: '+result.sha256+'\nTables verified: '+result.tableCount)}
 else throw Error('Usage: npm run db:backup -- /private/backup-dir OR npm run db:restore-drill -- /private/snapshot.sqlite /private/snapshot.sqlite.manifest.json /private/drill-dir');
}catch(e){console.error('Backup/restore verification failed: '+e.message);process.exitCode=1}
