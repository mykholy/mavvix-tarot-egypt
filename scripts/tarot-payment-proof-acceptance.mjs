import {join} from 'node:path';
export async function paymentProofAcceptance({operator,visitor,browser,base,successful,api,assert,pass,readFileSync,randomUUID,output}){
 const before=await successful(operator,{action:'read'});
 const product=before.config.products.find(p=>p.visible&&p.price>0&&p.image&&p.requestOnly&&!p.variations);
 const cfg={...before.config,payment:{whatsapp:false,instapay:true,instapayAddress:'qa@instapay',vodafoneCash:true,vodafoneCashNumber:'01012345678',proofEnabled:true},shippingEnabled:true,shipping:1000,shippingZones:undefined};
 await successful(operator,{action:'save',revision:before.revision,config:cfg});
 let reference;const guest=await browser.newContext({baseURL:base,extraHTTPHeaders:{'X-Real-IP':'192.0.2.199'}});
 try{
  for(const lang of ['ar','en'])for(const width of [320,1440]){
   const page=await guest.newPage();await page.setViewportSize({width,height:900});await page.goto('/'+lang+'/products/'+product.id);await page.getByRole('button',{name:lang==='ar'?'اطلبي القطعة':'Request item',exact:true}).click();const bag=page.getByRole('dialog',{name:lang==='ar'?'سلة التسوق':'Shopping bag'});const methods=bag.getByTestId('premium-payment-methods');await methods.waitFor();assert.equal(await methods.getByRole('radio').count(),3);assert.equal(await methods.getByRole('radio',{name:lang==='ar'?'الاتفاق مع المتجر':'Confirm with store',exact:true}).isChecked(),true);for(const [method,label] of [['vodafoneCash','Vodafone Cash'],['instapay','InstaPay']]){const card=methods.getByTestId('payment-option-'+method);await card.locator('img').evaluate(img=>img.decode());await card.click();const radio=methods.getByRole('radio',{name:label,exact:true});assert.equal(await radio.isChecked(),true);await radio.focus();assert.equal(await radio.evaluate(el=>el===document.activeElement),true);assert.equal(await card.locator('input').inputValue(),method);}assert.equal(await bag.locator('[data-testid=checkout-scroll]').evaluate(el=>el.scrollWidth>el.clientWidth+1),false);if(output){await methods.scrollIntoViewIfNeeded();await page.screenshot({path:join(output,'premium-checkout-payment-'+lang+'-'+width+'.png'),animations:'disabled'});}await page.close();
  }
  pass('Premium payment cards: local official brand assets decoded, only configured methods, accessible radio selection, AR/EN mobile and desktop');
  const customer={name:'QA Transfer',phone:'01098765432',email:'',notes:'',consent:true},address={country:'Egypt',governorate:'Cairo',city:'Nasr City',street:'QA Street',building:'',floor:'',apartment:'',landmark:''};
  const result=await successful(guest,{action:'checkout',id:randomUUID(),customer,address,paymentMethod:'vodafoneCash',items:[{id:product.id,quantity:1}]});reference=result.receipt.reference;assert.equal(result.receipt.paymentRecipient,'01012345678');assert.equal(result.receipt.paymentProofEnabled,true);assert.equal(result.receipt.paymentStatus,'pending');
  const currentBefore=await successful(operator,{action:'read'});await successful(operator,{action:'save',revision:currentBefore.revision,config:{...currentBefore.config,payment:{...currentBefore.config.payment,vodafoneCashNumber:'01112345678'}}});
  const bytes=readFileSync('public/assets/tarot-egypt/generated/hero-01.webp'),url='/api/tarot-egypt/payment-proof',headers={Origin:base,'Content-Type':'image/webp','X-Order-Reference':reference,'X-Order-Phone':customer.phone};
  assert.equal((await guest.request.post(url,{headers:{...headers,'X-Order-Phone':'01000000000'},data:bytes})).status(),404);
  assert.equal((await guest.request.post(url,{headers,data:bytes})).status(),200);
  assert.equal((await guest.request.get(url+'?reference='+reference)).status(),401);
  const privateProof=await operator.request.get(url+'?reference='+reference,{headers:{Cookie:(await operator.cookies()).map(c=>c.name+'='+c.value).join('; ')}});assert.equal(privateProof.status(),200);assert.equal(privateProof.headers()['content-type'],'image/webp');assert.equal(privateProof.headers()['cache-control'],'private, no-store');
  const tracked=(await successful(guest,{action:'track',reference,phone:customer.phone})).receipt;assert.equal(tracked.proofSubmitted,true);assert.equal(tracked.paymentStatus,'pending');assert.equal(tracked.paymentRecipient,'01012345678');
  const page=await guest.newPage();await page.setViewportSize({width:390,height:900});await page.goto('/en/track#reference='+reference);await page.locator('input[name=phone]').fill(customer.phone);await page.getByRole('button',{name:'Track',exact:true}).click();const transfer=page.getByTestId('transfer-instructions');await transfer.locator('[data-payment-mark=vodafoneCash] img').evaluate(img=>img.decode());await transfer.getByText('01012345678',{exact:true}).waitFor();await transfer.getByText('Receipt uploaded; awaiting independent store verification.',{exact:true}).waitFor();await transfer.locator('input[type=file]').setInputFiles({name:'qa-proof.webp',mimeType:'image/webp',buffer:bytes});const [uploaded]=await Promise.all([page.waitForResponse(r=>r.url().endsWith('/api/tarot-egypt/payment-proof')&&r.request().method()==='POST'),transfer.getByRole('button',{name:'Replace screenshot',exact:true}).click()]);assert.equal(uploaded.status(),200);await transfer.getByRole('button',{name:'Replace screenshot',exact:true}).waitFor();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  await successful(operator,{action:'status',reference,status:'cancelled'});assert.equal((await guest.request.post(url,{headers,data:bytes})).status(),404);
  const insta=await successful(guest,{action:'checkout',id:randomUUID(),customer,address,paymentMethod:'instapay',items:[{id:product.id,quantity:1}]});
  const instaRef=insta.receipt.reference;
  assert.equal(insta.receipt.paymentRecipient,'qa@instapay');
  assert.equal(insta.receipt.paymentProofEnabled,true);
  try{
   const instaHeaders={...headers,'X-Order-Reference':instaRef};
   assert.equal((await guest.request.post(url,{headers:instaHeaders,data:bytes})).status(),200);
   const instaTracked=(await successful(guest,{action:'track',reference:instaRef,phone:customer.phone})).receipt;
   assert.equal(instaTracked.proofSubmitted,true);
   assert.equal(instaTracked.paymentStatus,'pending');
   assert.equal(instaTracked.paymentRecipient,'qa@instapay');
   assert.equal((await guest.request.get(url+'?reference='+instaRef)).status(),401);
  }finally{await successful(operator,{action:'status',reference:instaRef,status:'cancelled'});}
  pass('InstaPay proof: first upload, recipient snapshot, private receipt and pending verification');
  pass('Manual transfer proof: configured Vodafone Cash recipient, optional address building, authenticated order upload, private owner-only download, pending verification and cancellation gate');
 }finally{await guest.close();const current=await successful(operator,{action:'read'});await successful(operator,{action:'save',revision:current.revision,config:{...current.config,payment:before.config.payment,shipping:before.config.shipping,shippingEnabled:before.config.shippingEnabled,shippingZones:before.config.shippingZones}});}
}
