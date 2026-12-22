import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const origin='https://lkspell.com';
const qaToken=process.env.TAROT_QA_EDGE_TOKEN||'';
// Optional authorized Cloudflare exception: never log or persist this value.
const edgeHeaders=qaToken?{'x-mavvix-qa-token':qaToken}:{};
console.log('Authorized QA token configured: '+(qaToken?'yes':'no'));
const out='test-results/tarot-public-visual';
const core=['','/shop','/sessions','/about','/guide','/gifts','/journal','/faq','/contact','/track','/account','/privacy','/terms'];
const safePath=/^\/(?:ar|en)(?:\/(?:shop|sessions|about|guide|gifts|journal|faq|contact|track|account|privacy|terms|admin|arabic-lunar-zodiac|(?:products|collections|journal|campaigns)\/[a-zA-Z0-9_-]+))?$/;
const key=path=>path.slice(1).replaceAll('/','-')+'-'+createHash('sha256').update(path).digest('hex').slice(0,8);
const results=[];
let browser;
let discoveryError='';
const preflight=[];
let sitemapRoutes=0;
let fatalError='';
await mkdir(join(out,'screenshots'),{recursive:true});
try {
 const {chromium}=await import(pathToFileURL(join(process.env.MAVVIX_TAROT_QA_PACKAGES||'/tmp/tarot-qa','node_modules/playwright/index.mjs')).href);
 async function probe(path){
  const row={path,status:null,contentType:null,server:null,edgeChallenge:false};
  let response;
  try{
   response=await fetch(origin+path,{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{Accept:path==='/sitemap.xml'?'application/xml,text/xml':'text/html',...edgeHeaders}});
   row.status=response.status;
   row.contentType=(response.headers.get('content-type')||'').split(';')[0];
   row.server=(response.headers.get('server')||'').slice(0,80);
   row.edgeChallenge=response.headers.get('cf-mitigated')==='challenge';
   row.ray=response.headers.get('cf-ray')||null;
   return {row,response};
  }catch{row.error='Network or TLS error';return {row,response:null};}
  finally{preflight.push(row);console.log('PREFLIGHT '+path+' '+(row.status??row.error)+' '+(row.server||'')+(row.edgeChallenge?' edge challenge':'')+(row.ray?' ray '+row.ray:''));}
 }
 // A denied sitemap must not be reported as a successful reduced-scope audit.
 // Check only a small number of public URLs before stopping on a blocked origin.
 const homes=await Promise.all(['/ar','/en'].map(probe));
 for(const home of homes)await home.response?.body?.cancel();
 const paths=new Set();
 const sitemap=await probe('/sitemap.xml');
 try{
  if(!sitemap.response?.ok)throw Error('Sitemap HTTP '+(sitemap.row.status??'network error'));
  if(!['application/xml','text/xml'].includes(sitemap.row.contentType))throw Error('Sitemap returned non-XML response');
  const xml=await sitemap.response.text();
  const discovered=new Set();
  for(const match of xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)){
   const url=new URL(match[1].replaceAll('&amp;','&'));
   if(url.origin!==origin||url.search||url.hash||!safePath.test(url.pathname)||['/ar/admin','/en/admin'].includes(url.pathname))throw Error('Unexpected sitemap URL; review allowlist or canonical origin');
   discovered.add(url.pathname);
  }
  if(!discovered.size||!discovered.has('/ar')||!discovered.has('/en'))throw Error('Empty or incomplete bilingual sitemap');
  if(discovered.size>300)throw Error('Sitemap exceeds 300-route safety cap; split audit before rerunning');
  for(const path of discovered)paths.add(path);
  sitemapRoutes=paths.size;
 }catch(e){discoveryError=e instanceof Error?e.message.slice(0,200):'Sitemap discovery failed';console.error(discoveryError);await sitemap.response?.body?.cancel().catch(()=>{});}
 if(homes.every(h=>h.row.status!==200))throw Error('Neither localized homepage passed HTTP preflight; stop without repeated requests. Verify authorized runner access and deployment.');
 const corePaths=new Set(['ar','en'].flatMap(lang=>core.map(p=>'/'+lang+p)));
 const all=[...new Set([...corePaths,...paths])].sort();
 const tasks=all.flatMap(path=>(corePaths.has(path)?[320,390,768,1440]:[390,1440]).map(width=>({path,width})));
 console.log('Discovered '+paths.size+' sitemap routes; '+tasks.length+' visual checks including guest account and policy routes');
 browser=await chromium.launch({headless:true});
 let cursor=0;
 async function worker(){
  while(cursor<tasks.length){
   const {path,width}=tasks[cursor++];
   const row={path,width,status:null,errors:[],brokenImages:0,blockedExternal:0,blockedWrites:0,blockedTelemetry:0,blockedEdgePosts:0,publicReviewReads:0,mockedGuestReads:0,blockedRequestKinds:[],requestFailures:[],teardownCancellations:0,screenshot:null,segments:[]};
   let ctx,page,closing=false;
   try{
    ctx=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block',locale:path.startsWith('/ar')?'ar-EG':'en-US'});
    await ctx.route('**/*',async route=>{
     const request=route.request(),url=new URL(request.url());
     if(url.origin!==origin){row.blockedExternal++;return route.abort('blockedbyclient');}
     const method=request.method();
     const readMethod=['GET','HEAD'].includes(method);
     if(!readMethod){
      // Edge control-plane requests are never transmitted by this read-only
      // audit. Count them separately; the actual HTML challenge/status remains
      // a failure. This is not a test of Cloudflare challenge completion.
      if(method==='POST'&&url.pathname.startsWith('/cdn-cgi/')){
       if(/^\/cdn-cgi\/rum\/?$/.test(url.pathname))row.blockedTelemetry++;
       else row.blockedEdgePosts++;
       return route.abort('blockedbyclient');
      }
      if(method==='POST'&&url.pathname==='/api/tarot-egypt'&&!url.search&&/^\/(ar|en)\/account$/.test(path)){
       let body;try{body=request.postDataJSON()}catch{}
       if(body&&body.action==='customerHistory'&&body.page===1&&Object.keys(body).length===2){row.mockedGuestReads++;return route.fulfill({status:401,contentType:'application/json',body:JSON.stringify({error:'unauthorized'})});}
      }
      let allowedReview=false;
      if(method==='POST'&&url.pathname==='/api/tarot-egypt'&&!url.search&&/^\/(ar|en)\/products\/[a-z0-9-]+$/.test(path)){
       let body;try{body=request.postDataJSON()}catch{}
       allowedReview=!!body&&body.action==='reviewsRead'&&body.productId===path.split('/').at(-1)&&body.page===1&&Object.keys(body).length===3;
      }
      if(!allowedReview){
       row.blockedWrites++;
       const endpoint=url.pathname==='/api/tarot-egypt'?'commerce-api':url.pathname==='/api/tarot-egypt/concierge'?'concierge-api':url.pathname.startsWith('/api/')?'other-api':'other-same-origin';
       const kind=method+' '+endpoint;
       if(!row.blockedRequestKinds.includes(kind))row.blockedRequestKinds.push(kind);
       return route.abort('blockedbyclient');
      }
      row.publicReviewReads++;
     }
     // Manually validate every redirect. Only same-origin GET/HEAD resource
     // redirects are allowed; document redirects and POST redirects fail closed.
     // A redirect is never forwarded to Chromium.
     const resource=request.resourceType();
     let target=url;
     try{
      for(let hop=0;hop<=3;hop++){
       const res=await route.fetch({url:target.href,headers:{...request.headers(),...(readMethod?edgeHeaders:{})},maxRedirects:0,maxRetries:0,timeout:20000});
       try{
        if([300,301,302,303,305,307,308].includes(res.status())){
         const location=res.headers()['location'];
         let next;try{if(location)next=new URL(location,target);}catch{}
         if(!readMethod||resource==='document'||hop===3||!next||next.origin!==origin||next.username||next.password||/^\/(?:ar|en)\/admin(?:\/|$)/.test(next.pathname)||next.pathname==='/admin'){
          row.errors.push('Unsafe or unexpected redirect: '+resource);
          return await route.abort('blockedbyclient');
         }
         target=next;
         continue;
        }
        await route.fulfill({response:res});return;
       }finally{await res.dispose();}
      }
     }catch(error){
      // Classify transport failures without logging URLs, headers, tokens or raw exception text.
      const msg=error instanceof Error?error.message:'';
      const reason=/target.*closed|context.*closed|disposed|browser.*closed/i.test(msg)?'closed':/timeout/i.test(msg)?'timeout':/ECONNRESET|socket hang up/i.test(msg)?'reset':/ENOTFOUND|EAI_AGAIN/i.test(msg)?'dns':/abort|cancel/i.test(msg)?'cancelled':'other';
      if(closing&&['closed','cancelled'].includes(reason))row.teardownCancellations++;
      else {const detail=resource+' / '+reason;row.requestFailures.push(detail);row.errors.push('Same-origin request failed: '+detail);}
      await route.abort('failed').catch(()=>{});
     }
    });
    page=await ctx.newPage();
    page.on('pageerror',()=>row.errors.push('uncaught JavaScript error'));
    page.on('response',res=>{
     const url=new URL(res.url());
     if(url.origin===origin&&res.status()>=400&&!(row.mockedGuestReads&&res.status()===401&&url.pathname==='/api/tarot-egypt')&&['document','script','stylesheet','image','font','fetch','xhr'].includes(res.request().resourceType()))row.errors.push('HTTP '+res.status()+' '+res.request().resourceType());
    });
    const nav=await page.goto(origin+path,{waitUntil:'load',timeout:25000});
    row.status=nav?.status()??null;
    row.contentType=(nav?.headers()['content-type']||'').split(';')[0];
    row.edgeChallenge=nav?.headers()['cf-mitigated']==='challenge';
    row.ray=nav?.headers()['cf-ray']||null;
    if(row.status===200&&row.contentType!=='text/html')row.errors.push('Unexpected document content type: '+(row.contentType||'missing'));
    if(row.edgeChallenge)row.errors.push('Cloudflare challenge on document');
    if(row.status!==200||new URL(page.url()).origin!==origin||new URL(page.url()).pathname!==path)throw Error('Unexpected HTTP status or redirect');
    await page.locator('main').first().waitFor({state:'visible',timeout:12000});
    await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,4000))]));
    const height=await page.evaluate(()=>document.documentElement.scrollHeight);
    const captureLimit=60000;
    if(height>captureLimit)row.errors.push('Page exceeds segmented capture safety cap');
    await page.evaluate(async()=>{
     const limit=Math.min(document.documentElement.scrollHeight,60000);
     for(let y=0;y<limit;y+=700){window.scrollTo(0,y);await new Promise(r=>setTimeout(r,65));}
     window.scrollTo(0,0);
     const visibleImages=()=>[...document.images].filter(i=>i.getBoundingClientRect().width>0&&i.getBoundingClientRect().height>0&&getComputedStyle(i).visibility!=='hidden');
     // Long catalog pages can still have in-flight lazy images following the first scroll.
     // Revisit each pending image to trigger native lazy loading; preserve failure if it
     // remains incomplete or has no decoded pixels after the bounded settling budget.
     const pending=visibleImages().filter(i=>!i.complete);
     for(const i of pending.slice(0,100)){i.scrollIntoView({block:'center',behavior:'instant'});await new Promise(r=>setTimeout(r,80));}
     window.scrollTo(0,0);
     await Promise.race([Promise.allSettled(visibleImages().map(i=>i.decode())),new Promise(r=>setTimeout(r,12000))]);
    });
    const facts=await page.evaluate(()=>{
     const visible=i=>i.getBoundingClientRect().width>0&&i.getBoundingClientRect().height>0&&getComputedStyle(i).visibility!=='hidden';
     const timing=performance.getEntriesByType('navigation')[0];
     return {lang:document.documentElement.lang,dir:document.documentElement.dir,overflow:document.documentElement.scrollWidth>innerWidth+1,title:document.title,pending:[...document.images].filter(i=>visible(i)&&!i.complete).length,failed:[...document.images].filter(i=>visible(i)&&i.complete&&i.naturalWidth===0).length,broken:[...document.images].filter(i=>visible(i)&&(!i.complete||i.naturalWidth===0)).length,domContentLoadedMs:Math.round(timing?.domContentLoadedEventEnd||0),loadMs:Math.round(timing?.loadEventEnd||0)};
    });
    const lang=path.split('/')[1];
    if(facts.lang!==lang||facts.dir!==(lang==='ar'?'rtl':'ltr'))row.errors.push('Incorrect language or direction');
    if(facts.overflow)row.errors.push('Horizontal overflow');
    if(!facts.title||/^404:/i.test(facts.title))row.errors.push('Missing or error title');
    row.brokenImages=facts.broken;
    if(facts.broken)row.errors.push('Broken or unloaded visible images: '+facts.broken+' (pending '+facts.pending+', failed '+facts.failed+')');
    row.domContentLoadedMs=facts.domContentLoadedMs;
    row.loadMs=facts.loadMs;
    if(row.blockedWrites)row.errors.push('Unexpected non-GET requests blocked; inspect public behavior: '+row.blockedRequestKinds.join(', '));
    const file=key(path)+'-'+width+'.png';
    if(height<=18000){
     await page.screenshot({path:join(out,'screenshots',file),fullPage:true,animations:'disabled',caret:'hide',timeout:15000});
     row.screenshot='screenshots/'+file;
    }else{
     // Overlapping document clips preserve the whole long page within the bounded capture budget.
     for(let y=0;y<Math.min(height,captureLimit);y+=7900){
      const segment=key(path)+'-'+width+'-y'+y+'.png';
      await page.screenshot({path:join(out,'screenshots',segment),fullPage:true,clip:{x:0,y,width,height:Math.min(8000,height-y)},animations:'disabled',caret:'hide',timeout:20000});
      row.segments.push('screenshots/'+segment);
     }
     row.screenshot=row.segments[0]??null;
    }
   }catch(e){
    row.errors.push(e instanceof Error?e.message.split('\n')[0].slice(0,200):'Audit error');
    // Preserve the original failure; capture only a rendered same-origin page.
    if(page&&!row.screenshot&&row.status!==null&&page.url().startsWith(origin+'/')){
     const file=key(path)+'-'+width+'-failure.png';
     try{await page.screenshot({path:join(out,'screenshots',file),animations:'disabled',caret:'hide',timeout:5000});row.screenshot='screenshots/'+file;}catch{}
    }
   }
   finally{closing=true;await ctx?.close().catch(()=>{});}
   row.errors=[...new Set(row.errors)];
   results.push(row);
   console.log((row.errors.length?'FAIL':'PASS')+' '+path+' '+width+'px '+(row.status??'network')+' '+row.errors.join('; '));
  }
 }
 await Promise.all([worker(),worker()]);
}catch(e){fatalError=e instanceof Error?e.message.slice(0,200):'Audit failed';console.error(fatalError);}
finally{await browser?.close().catch(()=>{});}
results.sort((a,b)=>a.path.localeCompare(b.path)||a.width-b.width);
const failures=results.filter(r=>r.errors.length);
await writeFile(join(out,'report.json'),JSON.stringify({origin,scope:'Anonymous, read-only public audit; external traffic and all non-GET/HEAD requests blocked except the validated anonymous product reviewsRead action; Cloudflare edge POSTs suppressed (edge challenge behavior not certified) and guest account history 401 simulated locally. No authenticated customer or owner data. Timings are not Lighthouse scores.',preflight,sitemapRoutes,discoveryError,fatalError,total:results.length,failed:failures.length,results},null,2));
const summary=['# Public live visual audit','','Origin: '+origin,'','Sitemap routes: '+sitemapRoutes,'Checks: '+results.length,'Failures: '+failures.length,'Screenshots: '+results.filter(r=>r.screenshot).length,'','No authenticated data or write actions. External requests blocked. Cloudflare edge POSTs suppressed and counted, not an edge challenge test; only the verified public product reviewsRead SELECT is permitted; anonymous account history 401 mocked locally (not a live account test). Optional authorized edge exception is not a representative performance benchmark. This is not human visual sign-off or Lighthouse.','',...preflight.map(r=>'- Preflight '+r.path+': '+(r.status??r.error)+(r.edgeChallenge?' (edge challenge)':'')),...(discoveryError?['Discovery failed: '+discoveryError]:[]),...(fatalError?['Audit stopped: '+fatalError]:[]),...failures.map(r=>'- '+r.path+' '+r.width+'px: '+r.errors.join('; '))].join('\n');
await writeFile(join(out,'summary.md'),summary+'\n');
if(process.env.GITHUB_STEP_SUMMARY)await import('node:fs/promises').then(fs=>fs.appendFile(process.env.GITHUB_STEP_SUMMARY,summary+'\n'));
if(discoveryError||fatalError||failures.length||!results.length)process.exitCode=1;
