import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';
import {eligibleArticles,enrichArticles} from './tarot-article-pack.mjs';
import nextEnv from '@next/env';
nextEnv.loadEnvConfig(process.cwd(),false);
const base=process.env.TAROT_PUBLIC_ORIGIN,email=process.env.MAVVIX_TAROT_ADMIN_EMAIL,password=process.env.MAVVIX_TAROT_ADMIN_PASSWORD;
if(!['https://tarot-egypt.mavvix.com','https://lkspell.com'].includes(base)&&!/^http:\/\/127\.0\.0\.1:\d+$/.test(base??''))throw Error('Unapproved origin');
if(!email||!password)throw Error('Missing owner credentials in deployment environment');
const args=process.argv.slice(2),revisionArg=args.find(a=>/^--revision=\d+$/.test(a)),planArg=args.find(a=>/^--plan=[a-f0-9]{64}$/.test(a));
if(args.length&&!(args.length===3&&args.includes('--apply')&&revisionArg&&planArg))throw Error('Preview: no arguments; apply: --apply --revision=N --plan=HASH');
let cookie='';
const headers=()=>({Origin:base,...(cookie?{Cookie:cookie}:{})});
async function api(data){
 const response=await fetch(base+'/api/tarot-egypt',{method:'POST',redirect:'error',signal:AbortSignal.timeout(30000),headers:{...headers(),'Content-Type':'application/json'},body:JSON.stringify(data)});
 if(!response.ok)throw Error(data.action+' rejected: '+response.status);
 const value=await response.json();
 if(data.action==='login'){
  cookie=response.headers.getSetCookie().map(s=>s.split(';')[0]).find(v=>/^tarot_egypt_admin=[a-f0-9]{64}$/.test(v))??'';
  if(!cookie||value.ok!==true)throw Error('Owner session not established');
 }
 return value;
}
const hash=value=>createHash('sha256').update(value).digest('hex');
await api({action:'login',email,password});
try{
 const before=await api({action:'read'});
 if(!Number.isSafeInteger(before.revision)||!before.config)throw Error('Invalid owner snapshot');
 const eligible=eligibleArticles(before.config),assets={};
 for(const name of new Set(eligible.map(x=>x.art))){
  const bytes=await readFile('public/assets/tarot-egypt/generated/'+name+'.webp');
  if(bytes.subarray(0,4).toString()!=='RIFF'||bytes.subarray(8,12).toString()!=='WEBP')throw Error('Invalid WebP');
  assets[name]=bytes;
 }
 const digest=hash(JSON.stringify([base,before.revision,before.config,eligible,Object.entries(assets).map(([name,bytes])=>[name,hash(bytes)])]));
 const preview=enrichArticles(before.config,Object.fromEntries(Object.entries(assets).map(([name,bytes])=>[name,hash(bytes)])));
 console.log(JSON.stringify({revision:before.revision,plan:digest,articles:eligible.map(e=>({id:e.id,englishWords:preview.articles.find(a=>a.id===e.id).body.en.split(/\s+/).length,arabicWords:preview.articles.find(a=>a.id===e.id).body.ar.split(/\s+/).length,illustration:e.art})),skipped:before.config.articles?.filter(a=>!eligible.some(e=>e.id===a.id)).map(a=>a.id)},null,2));
 if(!args.length){console.log('Preview only; no configuration or media writes.');}
 else{
  if(Number(revisionArg.slice(11))!==before.revision||planArg.slice(7)!==digest)throw Error('Stale preview; preview again');
  if(eligible.length){
   const images={};
   for(const [name,bytes] of Object.entries(assets)){
    const response=await fetch(base+'/api/tarot-egypt/media/upload',{method:'POST',redirect:'error',signal:AbortSignal.timeout(30000),headers:{...headers(),'Content-Type':'image/webp'},body:bytes});
    if(!response.ok)throw Error('Media upload failed: '+response.status);
    const {id}=await response.json();if(!/^[a-f0-9]{64}$/.test(id??''))throw Error('Invalid uploaded id');images[name]=id;
   }
   const config=enrichArticles(before.config,images);
   const saved=await api({action:'save',revision:before.revision,config});
   const after=await api({action:'read'});
   if(saved.revision!==before.revision+1||after.revision!==saved.revision||!isDeepStrictEqual(after.config,config))throw Error('Read-back mismatch; inspect before retry');
   console.log('Article content saved and verified. Existing custom articles, titles, visibility and all unrelated settings preserved.');
  }else console.log('No matching unedited articles; no writes.');
 }
}finally{await api({action:'logout'});}
