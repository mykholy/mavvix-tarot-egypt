import {join} from 'node:path';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const modules=[
 ['Overview','نظرة عامة'],['Analytics','الإحصائيات'],['Orders','الطلبات'],['Customers','العملاء'],['Bookings','الحجوزات'],['Products','المنتجات'],['Categories','التصنيفات'],['Services','الجلسات'],['Schedule','مواعيد العمل'],['Brand & content','الهوية والمحتوى'],['Media library','مكتبة الوسائط'],['Slider','السلايدر'],['Sections','أقسام الموقع'],['Zodiac','الأبراج'],['Arabic lunar zodiac','الأبراج القمرية العربية'],['Articles','المقالات'],['FAQ','الأسئلة الشائعة'],['Product sets','مجموعات المنتجات'],['Shipping zones','إدارة الشحن'],['Settings & contact','الإعدادات والتواصل'],['Staff & permissions','المشرفون والصلاحيات'],['Growth studio','مركز التسويق'],['Advertising pixels','ربط منصات الإعلانات'],['Landing pages','صفحات الحملات'],['Saved bags','السلات المحفوظة'],['Marketing display','أدوات التسويق'],['Loyalty points','برنامج الولاء'],['Promotions & coupons','العروض والكوبونات'],['Product reviews','تقييمات المنتجات']
];

async function capturePublicCandidate({browser,base,urls,output,assert,pass}){
 const folder=join(output,'public-candidate');await mkdir(folder,{recursive:true});
 const core=['','/shop','/sessions','/about','/guide','/gifts','/journal','/faq','/contact','/track','/account','/privacy','/terms','/admin'];
 const paths=[...new Set([...urls,...['ar','en'].flatMap(l=>core.map(p=>'/'+l+p))])].sort();
 const tasks=paths.flatMap(path=>[390,1440].map(width=>({path,width})));
 const results=[];let cursor=0;
 async function worker(){
  while(cursor<tasks.length){
   const {path,width}=tasks[cursor++],row={path,width,status:null,errors:[],capture:null,fullPage:false};
   let context;
   try{
    context=await browser.newContext({baseURL:base,viewport:{width,height:900},reducedMotion:'reduce',deviceScaleFactor:1,serviceWorkers:'block'});
    await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort('blockedbyclient'));
    const page=await context.newPage();
    page.on('pageerror',()=>row.errors.push('Uncaught JavaScript error'));
    const response=await page.goto(path,{waitUntil:'load',timeout:25000});row.status=response?.status()??null;
    if(row.status!==200||new URL(page.url()).pathname!==path)throw Error('Unexpected response or redirect');
    await page.locator('main').first().waitFor({state:'visible',timeout:10000});
    await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,2000))]));
    await page.evaluate(async()=>{
     const limit=Math.min(document.documentElement.scrollHeight,24000);
     for(let y=0;y<limit;y+=850){window.scrollTo(0,y);await new Promise(r=>setTimeout(r,35));}
     window.scrollTo(0,0);
     await Promise.race([Promise.allSettled([...document.images].filter(i=>i.getBoundingClientRect().width>0).map(i=>i.decode())),new Promise(r=>setTimeout(r,5000))]);
    });
    const facts=await page.evaluate(()=>({lang:document.documentElement.lang,dir:document.documentElement.dir,overflow:document.documentElement.scrollWidth>innerWidth+1,height:document.documentElement.scrollHeight,broken:[...document.images].filter(i=>i.getBoundingClientRect().width>0&&i.getBoundingClientRect().height>0&&(!i.complete||i.naturalWidth===0)).length}));
    const locale=path.split('/')[1];
    if(facts.lang!==locale||facts.dir!==(locale==='ar'?'rtl':'ltr'))row.errors.push('Incorrect locale or direction');
    if(facts.overflow)row.errors.push('Horizontal overflow');
    if(facts.broken){
     const images=await page.evaluate(()=>[...document.images].filter(i=>i.getBoundingClientRect().width>0&&i.getBoundingClientRect().height>0&&(!i.complete||i.naturalWidth===0)).map(i=>({src:i.currentSrc||i.getAttribute('src'),complete:i.complete,loading:i.loading,naturalWidth:i.naturalWidth})));
     row.imageFailures=images;
     row.errors.push('Broken or unresolved visible images: '+facts.broken);
    }
    row.fullPage=facts.height<=24000;
    const filename=path.slice(1).replace(/[^a-zA-Z0-9_-]+/g,'-').slice(0,120)+'-'+createHash('sha256').update(path).digest('hex').slice(0,8)+'-'+width+'.png';
    await page.screenshot({path:join(folder,filename),fullPage:row.fullPage,animations:'disabled',caret:'hide',timeout:15000});
    row.capture=filename;
   }catch(e){row.errors.push(e instanceof Error?e.message.split('\n')[0].slice(0,180):'Capture failed');}
   finally{await context?.close().catch(()=>{});}
   results.push(row);
   console.log('AUDIT_PUBLIC_VISUAL '+(row.errors.length?'FAIL':'PASS')+' '+path+' '+width+' '+row.errors.join('; '));
  }
 }
 await Promise.all([worker(),worker()]);
 results.sort((a,b)=>a.path.localeCompare(b.path)||a.width-b.width);
 const failures=results.filter(r=>r.errors.length);
 await writeFile(join(folder,'report.json'),JSON.stringify({scope:'Isolated release candidate using synthetic QA records only; not production visual acceptance',total:results.length,failed:failures.length,results},null,2));
 assert.equal(failures.length,0,failures.map(r=>r.path+' '+r.width+' '+r.errors.join('; ')).join('\n'));
 pass('Public candidate visual: '+results.length+' bilingual mobile/desktop checks and screenshots; synthetic data only');
}

export async function fullReleaseAudit({admin,browser,base,a,assert,pass,output}){
 const evidence=[],guest=await browser.newContext({baseURL:base,reducedMotion:'reduce'}),viewport=admin.viewportSize(),errors=[],onError=e=>errors.push(e.message);admin.on('pageerror',onError);
 try{
  const art=JSON.parse(await readFile('public/assets/tarot-egypt/generated/manifest.json','utf8'))['category-bracelets'];const derivative=await guest.request.get('/assets/tarot-egypt/generated/responsive/category-bracelets-'+art.sha256.slice(0,12)+'-v1-240.webp');assert.equal(derivative.status(),200);assert.match(derivative.headers()['content-type'],/^image\/webp/);assert.ok((await derivative.body()).length<art.bytes);pass('Responsive static WebP: fingerprinted derivative served and smaller than source');
  const responsivePage=await guest.newPage();try{await responsivePage.setViewportSize({width:390,height:900});await responsivePage.goto('/en/shop');const shopImages=responsivePage.locator('main article.group img');assert.ok(await shopImages.count()>=3);for(const i of [0,1]){assert.equal(await shopImages.nth(i).getAttribute('loading'),'eager');assert.equal(await shopImages.nth(i).getAttribute('fetchpriority'),'high');}for(let i=2,n=await shopImages.count();i<n;i++){assert.equal(await shopImages.nth(i).getAttribute('loading'),'lazy');assert.notEqual(await shopImages.nth(i).getAttribute('fetchpriority'),'high');}pass('Shop LCP: first two product images eager/high priority, remaining cards lazy');const source=await responsivePage.locator('main img[srcset*="/api/tarot-egypt/media/"]').first().getAttribute('srcset');assert.ok(source&&source.includes('?w=400 400w')&&source.includes('?w=480 480w'));const url=source.split(', ').find(x=>x.endsWith(' 400w')).split(' ')[0];const result=await guest.request.get(url);assert.equal(result.status(),200);assert.match(result.headers()['content-type'],/^image\/webp/);assert.ok((await result.body()).length>0);assert.equal((await guest.request.get(url.replace('w=400','w=401'))).status(),422);pass('Uploaded WebP narrow srcset: mobile markup, allowed image endpoint and invalid width rejection');}finally{await responsivePage.close();}
  const sitemap=await guest.request.get('/sitemap.xml');assert.equal(sitemap.status(),200);const xml=await sitemap.text(),urls=[...new Set(Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g),m=>new URL(m[1]).pathname))];assert.ok(urls.length>=100);
  for(let i=0;i<urls.length;i+=6){await Promise.all(urls.slice(i,i+6).map(async path=>{const response=await guest.request.get(path,{maxRedirects:0});assert.equal(response.status(),200,path);const html=await response.text();assert.match(html,/<main\b/,'missing main: '+path);assert.ok(!/<title>\s*404:/i.test(html),'not-found document title: '+path);const lng=path.split('/')[1];const root=html.match(/<html\b[^>]*>/i)?.[0]??'';assert.ok(root.includes('lang="'+lng+'"'),'root language: '+path);assert.ok(root.includes('dir="'+(lng==='ar'?'rtl':'ltr')+'"'),'root direction: '+path);}));}
  pass('Full public sitemap: '+urls.length+' unique routes, HTTP 200, main landmark and correct document language');
  if(output)await capturePublicCandidate({browser,base,urls,output,assert,pass});
  for(const lng of ['en','ar'])for(const width of [320,390,768,1440]){
   await admin.setViewportSize({width,height:900});await admin.goto('/'+lng+'/admin');
   for(const [en,ar] of modules){const label=lng==='ar'?ar:en;let nav;
    if(width<1024){await admin.getByRole('button',{name:lng==='ar'?'فتح القائمة':'Open menu',exact:true}).click();nav=admin.getByRole('dialog',{name:lng==='ar'?'قائمة الإدارة':'Management menu'}).getByRole('navigation');}else nav=admin.getByRole('navigation',{name:lng==='ar'?'أقسام الإدارة':'Admin navigation',exact:true});
    await nav.getByRole('button',{name:label,exact:true}).click();await admin.locator('main').getByRole('heading',{level:1,name:label,exact:true}).waitFor();await admin.evaluate(()=>document.fonts.ready);
    assert.equal(await admin.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,lng+' '+label+' horizontal document overflow');
    assert.equal(await admin.getByRole('button',{name:lng==='ar'?'حفظ التعديلات':'Save changes',exact:true}).count(),0,lng+' '+label+' unexpectedly dirty');
    assert.equal(await admin.locator('main').count(),1,lng+' '+label+' main landmark');
    if(en==='Overview'||en==='Analytics'){await admin.getByRole('heading',{name:lng==='ar'?'أداء المتجر':'Store performance',exact:true}).waitFor();assert.equal(await admin.getByRole('heading',{name:/Tarot Egypt performance|أداء تاروت إيجيبت/}).count(),0);}
    const filename='final-admin-'+lng+'-'+width+'-'+en.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.png';
    if(output)await admin.screenshot({path:join(output,filename),animations:'disabled',caret:'hide'});
    evidence.push({module:en,locale:lng,width,overflow:false,unexpectedDirty:false,capture:output?filename:null});
    console.log('AUDIT_ADMIN '+lng+' '+width+' '+label);
   }
  }
  assert.deepEqual(errors,[]);assert.equal(evidence.length,modules.length*2*4);if(output)await writeFile(join(output,'admin-responsive-report.json'),JSON.stringify({scope:'Isolated synthetic release candidate; screenshots are evidence for human inspection, not production visual sign-off',total:evidence.length,results:evidence},null,2));pass('All 29 admin modules mounted in both languages at 320/390/768/1440 (232 checks), no page errors, unsaved edits or horizontal document overflow; captures at all four widths');
 }finally{admin.off('pageerror',onError);await guest.close();if(viewport)await admin.setViewportSize(viewport);await admin.goto(a);}
}
