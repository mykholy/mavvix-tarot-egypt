export async function adminFooterAcceptance({admin,operator,browser,base,a,successful,assert,pass}){
 const before=await successful(operator,{action:'read'}),guest=await browser.newContext({baseURL:base,reducedMotion:'reduce'}),page=await guest.newPage();
 try{
  await admin.goto(a);await admin.getByRole('button',{name:'Brand & content',exact:true}).click();await admin.getByText('Footer copy',{exact:true}).click();
  const row=admin.getByTestId('footer-copy-care');await row.getByRole('textbox',{name:'English',exact:true}).fill('QA Customer Support');await row.getByRole('textbox',{name:'العربية',exact:true}).fill('دعم العملاء للاختبار');
  await admin.getByRole('button',{name:'Save changes',exact:true}).click();await admin.getByRole('button',{name:'Save changes',exact:true}).waitFor({state:'hidden'});
  for(const lang of ['ar','en']){for(const width of [320,1440]){await page.setViewportSize({width,height:900});await page.goto(a.replace(/\/en\//,'/'+lang+'/').replace(/\/admin$/,'')+'/shop');const footer=page.getByTestId('store-footer');await footer.getByRole('navigation',{name:lang==='ar'?'دعم العملاء للاختبار':'QA Customer Support',exact:true}).waitFor();assert.equal(await footer.locator('a[href$="/privacy"]').count(),1);assert.equal(await footer.evaluate(el=>el.scrollWidth>el.clientWidth+1),false);}}
  pass('Admin footer: saved bilingual copy reaches guest storefront, legal links retained and responsive widths');
 }finally{const current=await successful(operator,{action:'read'});await successful(operator,{action:'save',revision:current.revision,config:{...current.config,sitePresentation:before.config.sitePresentation}});await guest.close();await admin.goto(a);}
}
