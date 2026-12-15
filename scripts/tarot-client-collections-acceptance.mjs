export async function clientCollectionsAcceptance({admin,operator,browser,base,a,successful,assert,pass}){
 const before=await successful(operator,{action:'read'}),guest=await browser.newContext({baseURL:base}),page=await guest.newPage();
 const id='qa-actual-collection',blockId='qa-actual-showcase',name={ar:'مجموعة اختبار فعلية',en:'QA actual collection'};
 assert.ok(!before.config.categories.some(c=>c.id===id)&&!before.config.blocks.some(b=>b.id===blockId));
 const open=async()=>{await admin.goto(a);await admin.getByRole('navigation',{name:'Admin navigation'}).getByRole('button',{name:'Categories',exact:true}).click();await admin.getByTestId('category-overview').waitFor();};
 try{
  await open();
  assert.equal(await admin.getByTestId('client-collection-preview').count(),0);
  assert.equal(await admin.getByRole('button',{name:'Add client collections',exact:true}).count(),0);
  assert.equal(await admin.getByTestId('category-metric-0').textContent(),String(before.config.categories.length));
  assert.equal(await admin.getByTestId('category-metric-3').textContent(),String(before.config.products.filter(p=>p.visible).length));
  assert.equal((await successful(operator,{action:'read'})).revision,before.revision);
  await successful(operator,{action:'save',revision:before.revision,config:{...before.config,categories:[...before.config.categories,{id,name,image:null,visible:true}],blocks:[...before.config.blocks,{id:blockId,title:name,description:{ar:'',en:''},visible:true,image:null,catalog:{category:id,limit:8}}]}});
  await open();
  assert.equal(await admin.getByTestId('category-metric-0').textContent(),String(before.config.categories.length+1));
  await admin.getByRole('textbox',{name:'Search records'}).fill(name.en);
  await admin.getByRole('button',{name:'Edit '+name.en,exact:true}).waitFor();
  const saved=await successful(operator,{action:'read'});assert.equal(saved.config.products.length,before.config.products.length);
  for(const lang of ['ar','en']){await page.setViewportSize({width:390,height:900});await page.goto('/'+lang);const gallery=page.getByTestId('home-collection-gallery');await gallery.getByTestId('home-rail-collections').getByRole('region').waitFor();await gallery.locator('a[href$="/collections/'+id+'"]').waitFor();const section=page.getByTestId('catalog-showcase-'+blockId);await section.waitFor();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.equal(await section.locator('a[href$="/collections/'+id+'"]').count(),1);await page.goto('/'+lang+'/collections/'+id);await page.getByTestId('collection-hero').getByRole('heading',{name:name[lang],exact:true}).waitFor();await page.getByRole('button',{name:lang==='ar'?'إعادة ضبط':'Reset filters',exact:true}).click();assert.equal(await page.getByTestId('collection-hero').count(),1);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);}
  pass('Client collections: actual configured categories and counts only, no legacy setup panel, no invented products, dedicated bilingual collection pages');
 }finally{const current=await successful(operator,{action:'read'});if(current.config.categories.some(c=>c.id===id))await successful(operator,{action:'save',revision:current.revision,config:{...current.config,categories:before.config.categories,blocks:before.config.blocks}});await guest.close();await admin.goto(a);}
}
