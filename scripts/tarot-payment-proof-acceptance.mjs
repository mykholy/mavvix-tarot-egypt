export async function paymentProofAcceptance({operator,visitor,base,successful,api,assert,pass,readFileSync,randomUUID}){
 const before=await successful(operator,{action:'read'});
 const product=before.config.products.find(p=>p.visible&&p.price>0&&p.image);
 const cfg={...before.config,payment:{whatsapp:false,instapay:true,instapayAddress:'qa@instapay',vodafoneCash:true,vodafoneCashNumber:'01012345678',proofEnabled:true},shippingEnabled:true,shipping:1000,shippingZones:undefined};
 await successful(operator,{action:'save',revision:before.revision,config:cfg});
 let reference;
 try{
  const customer={name:'QA Transfer',phone:'01098765432',email:'',notes:'',consent:true},address={country:'Egypt',governorate:'Cairo',city:'Nasr City',street:'QA Street',building:'',floor:'',apartment:'',landmark:''};
  const result=await successful(visitor,{action:'checkout',id:randomUUID(),customer,address,paymentMethod:'vodafoneCash',items:[{id:product.id,quantity:1}]});reference=result.receipt.reference;assert.equal(result.receipt.paymentRecipient,'01012345678');assert.equal(result.receipt.paymentProofEnabled,true);assert.equal(result.receipt.paymentStatus,'pending');
  const bytes=readFileSync('public/assets/tarot-egypt/generated/hero-01.webp'),url='/api/tarot-egypt/payment-proof',headers={Origin:base,'Content-Type':'image/webp','X-Order-Reference':reference,'X-Order-Phone':customer.phone};
  assert.equal((await visitor.request.post(url,{headers:{...headers,'X-Order-Phone':'01000000000'},data:bytes})).status(),404);
  assert.equal((await visitor.request.post(url,{headers,data:bytes})).status(),200);
  assert.equal((await visitor.request.get(url+'?reference='+reference)).status(),401);
  const privateProof=await operator.request.get(url+'?reference='+reference);assert.equal(privateProof.status(),200);assert.equal(privateProof.headers()['content-type'],'image/webp');assert.equal(privateProof.headers()['cache-control'],'private, no-store');
  const tracked=(await successful(visitor,{action:'track',reference,phone:customer.phone})).receipt;assert.equal(tracked.proofSubmitted,true);assert.equal(tracked.paymentStatus,'pending');assert.equal(tracked.paymentRecipient,'01012345678');
  await successful(operator,{action:'status',reference,status:'cancelled'});assert.equal((await visitor.request.post(url,{headers,data:bytes})).status(),404);
  pass('Manual transfer proof: configured Vodafone Cash recipient, optional address building, authenticated order upload, private owner-only download, pending verification and cancellation gate');
 }finally{const current=await successful(operator,{action:'read'});await successful(operator,{action:'save',revision:current.revision,config:{...current.config,payment:before.config.payment,shipping:before.config.shipping,shippingEnabled:before.config.shippingEnabled,shippingZones:before.config.shippingZones}});}
}
