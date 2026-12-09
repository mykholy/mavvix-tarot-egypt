import {execFileSync} from 'node:child_process';
const files=execFileSync('git',['-c','safe.directory='+process.cwd(),'ls-files','-z'],{encoding:'utf8',maxBuffer:16*1024*1024}).split('\0').filter(Boolean);
function prohibited(path){
 const normalized=path.toLowerCase(),parts=normalized.split('/'),name=parts.at(-1);
 if(parts.includes('backups')||parts.includes('restore-drills'))return true;
 if(/^\.env(?:$|\.)/.test(name)&&name!=='.env.example')return true;
 if(/\.(?:sqlite|sqlite3|db)(?:$|[-.])/.test(name))return true;
 if(/\.(?:pem|key|p12|pfx)$/.test(name))return true;
 return /^(?:id_rsa|id_ed25519|id_ecdsa|credentials\.json|service-account\.json)$/.test(name);
}
const failures=files.filter(prohibited);
if(failures.length){console.error('Forbidden runtime or key files are tracked:');for(const path of failures)console.error(JSON.stringify(path));process.exitCode=1}
else console.log('PASS: no forbidden runtime/key file paths in '+files.length+' tracked files. Path check only; not a secret-history scan.');
