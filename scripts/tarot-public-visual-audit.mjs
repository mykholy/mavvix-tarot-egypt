import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const origin='https://tarot-egypt.mavvix.com';
const out='test-results/tarot-public-visual';
const core=['','/shop','/sessions','/about','/guide','/gifts','/journal','/faq','/contact','/track','/account','/privacy','/terms','/admin'];
const safePath=/^\/(?:ar|en)(?:\/(?:shop|sessions|about|guide|gifts|journal|faq|contact|track|account|privacy|terms|admin|arabic-lunar-zodiac|(?:products|collections|journal|campaigns)\/[a-zA-Z0-9_-]+))?$/;
const key=path=>path.slice(1).replaceAll('/','-')+'-'+createHash('sha256').update(path).digest('hex').slice(0,8);
const results=[];
let browser;
let discoveryError='';
await mkdir(join(out,'screenshots'),{recursive:true});
try {
 const {chromium}=await import(pathToFileURL(join(process.env.MAVVIX_TAROT_QA_PACKAGES||'/tmp/tarot-qa','node_modules/playwright/index.mjs')).href);
 const response=await fetch(origin+'/sitemap.xml',{redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error('Sitemap HTTP '+response.status);
 const xml=await response.text();
 const paths=new Set();
 for(const match of xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)){
  const url=new URL(match[1].replaceAll('&amp;','&'));
  if(url.origin!==origin||url.search||url.hash||!safePath.test(url.pathname)||url.pathname.endsWith('/admin'))throw Error('Unexpected sitemap URL; review allowlist or canonical origin');
  paths.add(url.pathname);
 }
 if(!paths.size||!paths.has('/ar')||!paths.has('/en'))throw Error('Empty or incomplete bilingual sitemap');
 if(paths.size>300)throw Error('Sitemap exceeds 300-route safety cap; split audit before rerunning');
 const corePaths=new Set(['ar','en'].flatMap(lang=>core.map(p=>'/'+lang+p)));
 const all=[...new Set([...corePaths,...paths])].sort();
 const tasks=all.flatMap(path=>(corePaths.has(path)?[320,390,768,1440]:[390,1440]).map(width=>({path,width})));
 console.log('Discovered '+paths.size+' sitemap routes; '+tasks.length+' visual checks including guest login and policy routes');
 browser=await chromium.launch({headless:true});
 let cursor=0;
 async function worker(){
  while(cursor<tasks.length){
   const {path,width}=tasks[cursor++];
   const row={path,width,status:null,errors:[],brokenImages:0,blockedExternal:0,blockedWrites:0,screenshot:null};
   let ctx;
   try{
    ctx=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block',locale:path.startsWith('/ar')?'ar-EG':'en-US'});
    await ctx.route('**/*',async route=>{
     const request=route.request(),url=new URL(request.url());
     if(url.origin!==origin){row.blockedExternal++;return route.abort('blockedbyclient');}
     if(!['GET','HEAD'].includes(request.method())){row.blockedWrites++;return route.abort('blockedbyclient');}
     return route.continue();
    });
    const page=await ctx.newPage();
    page.on('pageerror',()=>row.errors.push('uncaught JavaScript error'));
    page.on('response',res=>{
     const url=new URL(res.url());
     if(url.origin===origin&&res.status()>=400&&['document','script','stylesheet','image','font','fetch','xhr'].includes(res.request().resourceType()))row.errors.push('HTTP '+res.status()+' '+res.request().resourceType());
    });
    const nav=await page.goto(origin+path,{waitUntil:'load',timeout:25000});
    row.status=nav?.status()??null;
    if(row.status!==200||new URL(page.url()).origin!==origin||new URL(page.url()).pathname!==path)throw Error('Unexpected HTTP status or redirect');
    await page.locator('main').first().waitFor({state:'visible',timeout:12000});
    await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,4000))]));
    const height=await page.evaluate(()=>document.documentElement.scrollHeight);
    if(height>18000)row.errors.push('Page exceeds full-page capture budget');
    await page.evaluate(async()=>{
     const limit=Math.min(document.documentElement.scrollHeight,18000);
     for(let y=0;y<limit;y+=700){window.scrollTo(0,y);await new Promise(r=>setTimeout(r,65));}
     window.scrollTo(0,0);
     await Promise.race([Promise.allSettled([...document.images].filter(i=>i.getBoundingClientRect().width>0).map(i=>i.decode())),new Promise(r=>setTimeout(r,2500))]);
    });
    const facts=await page.evaluate(()=>{
     const visible=i=>i.getBoundingClientRect().width>0&&i.getBoundingClientRect().height>0&&getComputedStyle(i).visibility!=='hidden';
     const timing=performance.getEntriesByType('navigation')[0];
     return {lang:document.documentElement.lang,dir:document.documentElement.dir,overflow:document.documentElement.scrollWidth>innerWidth+1,title:document.title,broken:[...document.images].filter(i=>visible(i)&&(!i.complete||i.naturalWidth===0)).length,domContentLoadedMs:Math.round(timing?.domContentLoadedEventEnd||0),loadMs:Math.round(timing?.loadEventEnd||0)};
    });
    const lang=path.split('/')[1];
    if(facts.lang!==lang||facts.dir!==(lang==='ar'?'rtl':'ltr'))row.errors.push('Incorrect language or direction');
    if(facts.overflow)row.errors.push('Horizontal overflow');
    if(!facts.title||/^404:/i.test(facts.title))row.errors.push('Missing or error title');
    row.brokenImages=facts.broken;
    if(facts.broken)row.errors.push('Broken or unloaded visible images: '+facts.broken);
    row.domContentLoadedMs=facts.domContentLoadedMs;
    row.loadMs=facts.loadMs;
    if(row.blockedWrites)row.errors.push('Unexpected non-GET requests blocked; inspect public behavior');
    const file=key(path)+'-'+width+'.png';
    await page.screenshot({path:join(out,'screenshots',file),fullPage:height<=18000,animations:'disabled',caret:'hide',timeout:15000});
    row.screenshot='screenshots/'+file;
   }catch(e){row.errors.push(e instanceof Error?e.message.split('\n')[0].slice(0,200):'Audit error');}
   finally{await ctx?.close().catch(()=>{});}
   row.errors=[...new Set(row.errors)];
   results.push(row);
   console.log((row.errors.length?'FAIL':'PASS')+' '+path+' '+width+'px '+(row.status??'network')+' '+row.errors.join('; '));
  }
 }
 await Promise.all([worker(),worker()]);
}catch(e){discoveryError=e instanceof Error?e.message.slice(0,200):'Discovery failed';console.error(discoveryError);}
finally{await browser?.close().catch(()=>{});}
results.sort((a,b)=>a.path.localeCompare(b.path)||a.width-b.width);
const failures=results.filter(r=>r.errors.length);
await writeFile(join(out,'report.json'),JSON.stringify({origin,scope:'Anonymous, read-only public audit; external traffic and non-GET/HEAD requests blocked. No authenticated customer or owner data. Timings are not Lighthouse scores.',discoveryError,total:results.length,failed:failures.length,results},null,2));
const summary=['# Public live visual audit','','Origin: '+origin,'','Checks: '+results.length,'Failures: '+failures.length,'Screenshots: '+results.filter(r=>r.screenshot).length,'','No authenticated data or write actions. External requests blocked. This is not human visual sign-off or Lighthouse.','',...(discoveryError?['Discovery failed: '+discoveryError]:[]),...failures.map(r=>'- '+r.path+' '+r.width+'px: '+r.errors.join('; '))].join('\n');
await writeFile(join(out,'summary.md'),summary+'\n');
if(process.env.GITHUB_STEP_SUMMARY)await import('node:fs/promises').then(fs=>fs.appendFile(process.env.GITHUB_STEP_SUMMARY,summary+'\n'));
if(discoveryError||failures.length||!results.length)process.exitCode=1;
