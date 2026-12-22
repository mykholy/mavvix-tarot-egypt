import {isDeepStrictEqual} from 'node:util';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {neutralizeSavedCopy} from './tarot-neutral-copy.mjs';

export function planSavedCopy(base,before){
 const {config,changes}=neutralizeSavedCopy(before.config);
 const at=(root,path)=>path.split('.').reduce((value,key)=>value?.[key],root);
 const edits=changes.map(path=>({path,before:at(before.config,path),after:at(config,path)}));
 const plan=createHash('sha256').update(JSON.stringify([base,before.revision,before.config,config])).digest('hex');
 return {config,edits,plan};
}

export async function updateSavedCopy({base,email,password,expectedRevision,expectedPlan,report=console.log}){
 const url=new URL(base);
 const loopback=url.protocol==='http:'&&url.hostname==='127.0.0.1'&&!!url.port;
 if(url.origin!==base||!(base==='https://tarot-egypt.mavvix.com'||base==='https://lkspell.com'||loopback)||!email||!password)throw Error('Set trusted origin and owner credentials.');
 if((expectedRevision===undefined)!==(expectedPlan===undefined)||expectedRevision!==undefined&&(!Number.isSafeInteger(expectedRevision)||expectedRevision<0||!(/^[a-f0-9]{64}$/).test(expectedPlan)))throw Error('Invalid preview revision or plan.');
 let cookie='';
 async function api(data){
  const response=await fetch(base+'/api/tarot-egypt',{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(30000),
   headers:{Origin:base,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(data)
  });
  if(!response.ok)throw Error('Owner API rejected '+data.action+': '+response.status);
  const body=await response.json();
  if(data.action==='login'){
   const session=response.headers.getSetCookie().map(value=>value.split(';')[0]).find(value=>/^tarot_egypt_admin=[a-f0-9]{64}$/.test(value));
   if(!session||body.ok!==true)throw Error('Owner session not established.');
   cookie=session;
  }
  return body;
 }
 await api({action:'login',email,password});
 let failure;
 try{
  const before=await api({action:'read'});
  if(!Number.isSafeInteger(before.revision)||!before.config||typeof before.config!=='object')throw Error('Invalid owner config response.');
  const {config,edits,plan}=planSavedCopy(base,before);
  report(JSON.stringify({revision:before.revision,plan,changes:edits},null,2));
  if(expectedRevision===undefined){report('No configuration writes performed.');return;}
  if(expectedRevision!==before.revision)throw Error('Revision changed; preview again before applying.');
  if(plan!==expectedPlan)throw Error('Plan changed; preview again before applying.');
  if(!edits.length){report('No configuration writes performed.');return;}
  const saved=await api({action:'save',revision:before.revision,config});
  if(saved.revision!==before.revision+1||!isDeepStrictEqual(saved.config,config))throw Error('Unexpected save snapshot; inspect current config before retrying.');
  const after=await api({action:'read'});
  if(after.revision!==before.revision+1||!isDeepStrictEqual(after.config,config))throw Error('Post-save verification failed; inspect current config before retrying.');
  report('Owner API save verified.');
 }catch(error){failure=error;throw error;}finally{
  try{await api({action:'logout'});report('Owner session closed.');}
  catch(cleanup){if(failure)throw new AggregateError([failure,cleanup],'Operation and session cleanup failed.');throw Error('Owner session cleanup failed; do not assume a failed write or retry without previewing.',{cause:cleanup});}
 }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const args=process.argv.slice(2);
 const revisionArg=args.find(arg=>/^--revision=\d+$/.test(arg));
 const planArg=args.find(arg=>/^--plan=[a-f0-9]{64}$/.test(arg));
 if(args.length&&!(args.length===3&&args.includes('--apply')&&revisionArg&&planArg))throw Error('Preview: no arguments. Apply: --apply --revision=<preview revision> --plan=<preview plan>.');
 const {default:nextEnv}=await import('@next/env');
 nextEnv.loadEnvConfig(process.cwd(),false);
 await updateSavedCopy({base:process.env.TAROT_PUBLIC_ORIGIN,email:process.env.MAVVIX_TAROT_ADMIN_EMAIL,password:process.env.MAVVIX_TAROT_ADMIN_PASSWORD,expectedRevision:revisionArg===undefined?undefined:Number(revisionArg.slice(11)),expectedPlan:planArg?.slice(7)});
}