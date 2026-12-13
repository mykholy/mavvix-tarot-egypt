import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,mkdir,readFile,writeFile,appendFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {setTimeout as sleep} from 'node:timers/promises';

const form=process.env.TAROT_LIGHTHOUSE_FORM||'mobile';
if(!['mobile','desktop'].includes(form))throw Error('Invalid Lighthouse form factor');
const base='http://127.0.0.1:31472';
const out=resolve('test-results/tarot-lighthouse');
const cli='/tmp/tarot-lighthouse/node_modules/.bin/lighthouse';
const run=promisify(execFile);
const paths=['ar','en'].flatMap(l=>['','/shop','/products/te-001','/sessions'].map(p=>'/'+l+p));
const targets={performance:90,accessibility:95,'best-practices':95,seo:95};
const rows=[];
const attempts=form==='mobile'?3:1;
const median=values=>[...values].sort((a,b)=>a-b)[Math.floor(values.length/2)];
let server,folder,serverExited=false,setupError='';
await mkdir(out,{recursive:true});
try{
 folder=await mkdtemp(join(tmpdir(),'tarot-lighthouse-'));
 server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','31472'],{
  env:{...process.env,MAVVIX_TAROT_LIVE:'enabled',MAVVIX_TAROT_DB_PATH:join(folder,'candidate.sqlite'),MAVVIX_TAROT_ADMIN_EMAIL:'lighthouse@example.invalid',MAVVIX_TAROT_ADMIN_PASSWORD:randomUUID()+randomUUID(),TAROT_PUBLIC_ORIGIN:base,TAROT_AI_ENABLED:'0',TAROT_AD_PIXEL_RUNTIME_APPROVED:'0',TAROT_AD_PIXEL_KILL_SWITCH:'1'},stdio:'ignore'
 });
 server.on('exit',()=>{serverExited=true;});server.on('error',()=>{serverExited=true;});
 let ready=false;
 for(let i=0;i<90&&!serverExited;i++){
  try{const r=await fetch(base+'/ar',{redirect:'manual',signal:AbortSignal.timeout(2000)});await r.body?.cancel();if(r.status===200){ready=true;break;}}catch{}
  await sleep(500);
 }
 if(!ready)throw Error('Isolated candidate did not start');
 for(const path of paths){
  const row={path,form,scores:{},belowTarget:[],error:null,report:null};
  try{
   const response=await fetch(base+path,{redirect:'manual',signal:AbortSignal.timeout(10000)});
   await response.body?.cancel();
   if(response.status!==200)throw Error('Page preflight HTTP '+response.status);
   const reports=[];
   const stem=path.slice(1).replaceAll('/','-');
   for(let attempt=1;attempt<=attempts;attempt++){
    const filename=stem+'-run-'+attempt+'.json',file=join(out,filename);
    const args=[base+path,'--quiet','--output=json','--output-path='+file,'--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage','--only-categories=performance,accessibility,best-practices,seo','--max-wait-for-load=45000'];
    if(form==='desktop')args.push('--preset=desktop');
    await run(cli,args,{timeout:120000,maxBuffer:2*1024*1024});
    const report=JSON.parse(await readFile(file,'utf8'));
    if(report.runtimeError)throw Error('Lighthouse runtime '+(report.runtimeError.code||'error'));
    if(new URL(report.finalDisplayedUrl||report.finalUrl).href!==base+path)throw Error('Unexpected Lighthouse final URL');
    const scores={};
    for(const category of Object.keys(targets)){
     const score=report.categories?.[category]?.score;
     if(typeof score!=='number'||!Number.isFinite(score))throw Error('Missing category: '+category);
     scores[category]=Math.round(score*100);
    }
    reports.push({filename,scores,metrics:Object.fromEntries(['largest-contentful-paint','first-contentful-paint','cumulative-layout-shift','total-blocking-time','speed-index'].map(id=>[id,report.audits?.[id]?.numericValue??null]))});
    row.attempts=reports;
    console.log('LIGHTHOUSE_SAMPLE '+form+' '+path+' '+attempt+' '+JSON.stringify(scores));
   }
   for(const [category,target] of Object.entries(targets)){
    row.scores[category]=median(reports.map(r=>r.scores[category]));
    if(row.scores[category]<target)row.belowTarget.push(category);
   }
   row.metrics=Object.fromEntries(Object.keys(reports[0].metrics).map(id=>{const values=reports.map(r=>r.metrics[id]).filter(Number.isFinite);return [id,values.length===reports.length?median(values):null];}));
   row.performanceRange=[Math.min(...reports.map(r=>r.scores.performance)),Math.max(...reports.map(r=>r.scores.performance))];
   row.report=reports.map(r=>r.filename);
  }catch(e){row.error=e instanceof Error&&e.code==='ETIMEDOUT'?'Lighthouse timeout':e instanceof Error?e.message.split('\n')[0].slice(0,180):'Audit failed';}
  rows.push(row);console.log('LIGHTHOUSE '+form+' '+path+' '+(row.error||JSON.stringify(row.scores))+(row.belowTarget.length?' below targets: '+row.belowTarget.join(', '):''));
 }
}catch(e){setupError=e instanceof Error?e.message.slice(0,180):'Setup failed';}
finally{
 if(server&&!serverExited){server.kill('SIGTERM');for(let i=0;i<20&&!serverExited;i++)await sleep(100);if(!serverExited)server.kill('SIGKILL');}
 if(folder)await rm(folder,{recursive:true,force:true});
}
const incomplete=rows.length!==paths.length||rows.some(r=>r.error);
const below=rows.filter(r=>r.belowTarget.length);
const summary=['# Candidate Lighthouse — '+form,'','Isolated loopback build with synthetic catalog; not deployed PageSpeed, field data, or production SEO certification. Mobile scores use the median of three independent attempts; desktop uses one. Every attempt is retained. Score targets are diagnostic; below-target rows need review. Runtime or missing reports fail this job.','','| Page | Performance | Accessibility | Best practices | SEO | Result |','|---|---:|---:|---:|---:|---|',...rows.map(r=>'| '+r.path+' | '+Object.keys(targets).map(k=>r.scores[k]??'—').join(' | ')+' | '+(r.error?'ERROR':r.belowTarget.length?'Below target':'At target')+' |'),'','Targets: 90 / 95 / 95 / 95.','Below target: '+below.length+'/'+rows.length,...(setupError?['Setup error: '+setupError]:[])].join('\n');
await writeFile(join(out,'summary.json'),JSON.stringify({scope:'isolated candidate',form,attempts,targets,setupError,rows},null,2));
await writeFile(join(out,'summary.md'),summary+'\n');
if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,summary+'\n');
if(setupError||incomplete)process.exitCode=1;
