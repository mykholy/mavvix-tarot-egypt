export async function storefrontNavigationAcceptance({browser,base,assert,pass,output}){
 const {join}=await import('node:path');
 for(const lang of ['ar','en'])for(const width of [390,1920]){
  const ctx=await browser.newContext({baseURL:base,viewport:{width,height:900},reducedMotion:'reduce'});
  const page=await ctx.newPage();
  // Exercise actual browser clicks without relying on Next RSC requests.
  await ctx.route('**/*',r=>{const req=r.request(),url=new URL(req.url());return url.searchParams.has('_rsc')||req.headers()['rsc']==='1'?r.abort('blockedbyclient'):r.continue()});
  const home='/'+lang;
  const clickTo=async(locator,path)=>{await locator.scrollIntoViewIfNeeded();await Promise.all([page.waitForURL(u=>u.pathname===path,{timeout:15000}),locator.click()]);await page.locator('#store-main').waitFor();assert.equal(new URL(page.url()).pathname,path);};
  try{
   await page.goto(home+'/shop');await clickTo(page.getByTestId('store-home-link'),home);
   const quick=page.getByRole('navigation',{name:lang==='ar'?'تصفحي الأقسام':'Explore the boutique'});
   await clickTo(quick.locator('a[href="'+home+'/shop"]'),home+'/shop');
   const card=page.getByTestId('store-product-card').first();await card.waitFor();const img=card.getByTestId('product-image-link');const target=await img.getAttribute('href');assert.ok(target?.startsWith(home+'/products/'));
   const image=img.locator('img');await image.waitFor();assert.equal(await image.evaluate(el=>getComputedStyle(el).objectFit),'contain');assert.equal(await card.evaluate(el=>el.scrollWidth>el.clientWidth+1),false);
   if(output)await card.screenshot({path:join(output,'premium-product-card-'+lang+'-'+width+'.png'),animations:'disabled'});
   await clickTo(img,target);await clickTo(page.getByTestId('store-home-link'),home);
   const cat=page.getByTestId('home-collection-gallery').locator('a[href^="'+home+'/collections/"]').first();await cat.waitFor();const category=await cat.getAttribute('href');assert.ok(category?.startsWith(home+'/collections/'));await clickTo(cat,category);
   await page.getByTestId('collection-hero').waitFor();
   if(width===390){
    await page.getByRole('button',{name:lang==='ar'?'القائمة':'Menu',exact:true}).click();const menu=page.getByRole('dialog',{name:lang==='ar'?'قائمة الموقع':'Site menu'});await menu.waitFor();await clickTo(menu.getByTestId('drawer-home-link'),home);
    await page.getByRole('button',{name:lang==='ar'?'القائمة':'Menu',exact:true}).click();await clickTo(page.getByRole('dialog',{name:lang==='ar'?'قائمة الموقع':'Site menu'}).locator('a[href="'+home+'/shop"]'),home+'/shop');
   }else{await clickTo(page.getByRole('navigation',{name:lang==='ar'?'التنقل الرئيسي':'Main navigation'}).locator('a[href="'+home+'/shop"]'),home+'/shop');}
   await clickTo(page.getByTestId('footer-home-link'),home);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  }finally{await ctx.close();}
 }
 // A browser that allows reads but rejects writes must not silently discard the bag.
 const degraded=await browser.newContext({baseURL:base,viewport:{width:390,height:900},reducedMotion:'reduce'});
 try{
  await degraded.addInitScript(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='tarot-egypt-live-cart')throw new Error('storage write blocked');return original.call(this,k,v)}});
  const page=await degraded.newPage();await page.goto('/en/shop');
  await page.getByTestId('store-product-card').locator('button.store-product-cta:not([disabled])').first().click();
  const bag=page.getByRole('dialog',{name:'Shopping bag'});await bag.waitFor();await bag.getByText('1 items',{exact:true}).waitFor();await bag.getByRole('button',{name:'Close',exact:true}).click();
  let warned=false;page.once('dialog',async dialog=>{warned=dialog.type()==='confirm'&&dialog.message().includes('shopping bag');await dialog.dismiss()});
  await page.getByTestId('store-home-link').click();assert.equal(warned,true);assert.equal(new URL(page.url()).pathname,'/en/shop');
  await page.getByRole('button',{name:'Shopping bag',exact:true}).click();await bag.getByText('1 items',{exact:true}).waitFor();
  await bag.getByRole('button',{name:'Close',exact:true}).click();page.once('dialog',dialog=>dialog.accept());
  await Promise.all([page.waitForURL(u=>u.pathname==='/en'),page.getByTestId('store-home-link').click()]);
 }finally{await degraded.close()}
 pass('Storefront actual-click navigation: logo, mobile drawer logo/menu, desktop navigation, quick sections, collections, product image and footer in AR/EN; RSC blocked; card contain and no overflow');
}
