import {adminFooterAcceptance} from './tarot-admin-footer-acceptance.mjs';
export async function adminShowcaseAcceptance({admin,operator,browser,base,a,successful,assert,pass}){
 const before=await successful(operator,{action:'read'}),category=before.config.categories.find(c=>c.visible&&before.config.products.filter(p=>p.category===c.id&&p.visible).length>=2);assert.ok(category);
 const guest=await browser.newContext({baseURL:base,reducedMotion:'reduce'}),page=await guest.newPage();await page.setViewportSize({width:390,height:900});
 try{await admin.goto(a);await admin.getByRole('button',{name:'Sections',exact:true}).click();await admin.getByRole('button',{name:'Add',exact:true}).click();const row=admin.locator('[data-testid^="home-section-"]').last();const id=(await row.getAttribute('data-testid')).replace('home-section-','');const title=row.getByRole('group',{name:'Section title',exact:true});await title.getByRole('textbox',{name:'English',exact:true}).fill('QA Seasonal Collection');await title.getByRole('textbox',{name:'العربية',exact:true}).fill('مجموعة اختبار موسمية');await row.getByLabel('Showcase category',{exact:true}).selectOption(category.id);await row.getByLabel('Product limit',{exact:true}).fill('2');await row.getByLabel('Visible',{exact:true}).check();await admin.getByRole('button',{name:'Save changes',exact:true}).click();await admin.getByRole('button',{name:'Save changes',exact:true}).waitFor({state:'hidden'});
 for(const lang of ['ar','en']){await page.goto('/'+lang);const section=page.getByTestId('catalog-showcase-'+id);await section.getByRole('heading',{name:lang==='ar'?'مجموعة اختبار موسمية':'QA Seasonal Collection',exact:true}).waitFor();assert.equal(await section.locator('article').count(),2);assert.equal(await section.getByRole('link',{name:lang==='ar'?'عرض المجموعة':'View collection',exact:true}).getAttribute('href'),'/'+lang+'/collections/'+category.id);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);}
 const populated=await successful(operator,{action:'read'});await successful(operator,{action:'save',revision:populated.revision,config:{...populated.config,products:populated.config.products.map(p=>p.category===category.id?{...p,visible:false}:p)}});
 try{for(const lang of ['ar','en']){await page.goto('/'+lang);assert.equal(await page.getByTestId('home-collection-gallery').locator('a[href="/'+lang+'/collections/'+category.id+'"]').count(),0);assert.equal(await page.getByTestId('catalog-showcase-'+id).count(),0);await page.goto('/'+lang+'/shop');assert.equal(await page.getByRole('button',{name:category.name[lang],exact:true}).count(),0);}}finally{const c=await successful(operator,{action:'read'});await successful(operator,{action:'save',revision:c.revision,config:{...c.config,products:populated.config.products}});}
 for(const lang of ['ar','en']){await page.goto('/'+lang);await page.getByTestId('home-collection-gallery').locator('a[href="/'+lang+'/collections/'+category.id+'"]').waitFor();await page.getByTestId('catalog-showcase-'+id).waitFor();}
 pass('Discovery: empty visible categories hidden from home and shop, automatically restored after publishing products; category records preserved.');
 pass('Admin catalog showcase: custom section, category, product limit and bilingual collection link');
 const stale=await successful(operator,{action:'read'}),missingShowcase='qa-missing-showcase';
 await successful(operator,{action:'save',revision:stale.revision,config:{...stale.config,blocks:stale.config.blocks.map(b=>b.id===id?{...b,catalog:{category:missingShowcase,limit:2}}:b)}});
 await admin.goto(a);await admin.getByRole('button',{name:'Sections',exact:true}).click();await admin.getByRole('textbox',{name:'Search records',exact:true}).fill(id);await admin.getByRole('button',{name:'Edit '+id,exact:true}).click();
 const staleRow=admin.getByTestId('home-section-'+id),staleSelect=staleRow.getByLabel('Showcase category',{exact:true});
 assert.equal(await staleSelect.inputValue(),'');assert.equal(await staleSelect.locator('option[value="'+missingShowcase+'"]').count(),0);
 await staleRow.getByRole('button',{name:'Clear showcase link',exact:true}).click();await admin.getByRole('button',{name:'Save changes',exact:true}).click();await admin.getByRole('button',{name:'Save changes',exact:true}).waitFor({state:'hidden'});
 assert.equal((await successful(operator,{action:'read'})).config.blocks.find(b=>b.id===id).catalog,undefined);
 pass('Homepage showcase: deleted category excluded from selection and stale link can be cleared.');

 }finally{const current=await successful(operator,{action:'read'});await successful(operator,{action:'save',revision:current.revision,config:{...current.config,blocks:before.config.blocks}});await guest.close();await admin.goto(a);}

 // Exercise a legacy destination plus hidden and empty categories in the isolated QA database.
 const giftBefore=await successful(operator,{action:'read'});
 const giftContext=await browser.newContext({baseURL:base,reducedMotion:'reduce'}),giftPage=await giftContext.newPage();
 const missing='qa-missing-gift-target',hidden='qa-hidden-gift-target',empty='qa-empty-gift-target';
 const fixtureCard={id:'occasion',title:{ar:'هدية اختبار',en:'QA gift'},cta:{ar:'المتجر',en:'Shop'},image:null,category:missing,visible:true};
 try{
   await successful(operator,{action:'save',revision:giftBefore.revision,config:{...giftBefore.config,giftCards:[fixtureCard],categories:[...giftBefore.config.categories,{id:hidden,name:{ar:'مخفي',en:'QA hidden'},image:null,visible:false},{id:empty,name:{ar:'فارغ',en:'QA empty'},image:null,visible:true}]}});
   await admin.goto(a);await admin.getByRole('button',{name:'Brand & content',exact:true}).click();await admin.getByText('Gift showcase cards',{exact:true}).click();
   const editor=admin.getByTestId('gift-editor-occasion'),select=editor.getByLabel('Target category');
   assert.equal(await select.inputValue(),'');assert.equal(await select.locator('option[value="'+missing+'"]').count(),0);assert.equal(await select.locator('option[value="'+hidden+'"]').count(),0);assert.equal(await select.locator('option[value="'+empty+'"]').count(),0);assert.equal(await select.locator('option[value="'+category.id+'"]').count(),1);
   for(const lang of ['ar','en']){await giftPage.goto('/'+lang+'/gifts');assert.equal(await giftPage.getByTestId('gift-card-occasion').getAttribute('href'),'/'+lang+'/shop');}
   await editor.getByRole('button',{name:'Use shop permanently'}).click();await admin.getByRole('button',{name:'Save changes',exact:true}).click();await admin.getByRole('button',{name:'Save changes',exact:true}).waitFor({state:'hidden'});
   assert.equal((await successful(operator,{action:'read'})).config.giftCards[0].category,null);
   await select.selectOption(category.id);await admin.getByRole('button',{name:'Save changes',exact:true}).click();await admin.getByRole('button',{name:'Save changes',exact:true}).waitFor({state:'hidden'});
   for(const lang of ['ar','en']){await giftPage.goto('/'+lang+'/gifts');assert.equal(await giftPage.getByTestId('gift-card-occasion').getAttribute('href'),'/'+lang+'/collections/'+category.id);}
   pass('Gift destinations: missing, hidden and empty categories excluded; shop fallback, explicit clear and valid destination save verified in both languages.');
 }finally{const current=await successful(operator,{action:'read'});await successful(operator,{action:'save',revision:current.revision,config:{...current.config,categories:giftBefore.config.categories,giftCards:giftBefore.config.giftCards}});await giftContext.close();await admin.goto(a);}
 await adminFooterAcceptance({admin,operator,browser,base,a,successful,assert,pass});
}
