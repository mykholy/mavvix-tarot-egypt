export async function granularOperationsAcceptance({operator,browser,base,successful,api,assert,pass,randomUUID}){
 const password=randomUUID()+randomUUID(),ctx=await browser.newContext({baseURL:base,extraHTTPHeaders:{'X-Real-IP':'192.0.2.211'}});
 const account=await successful(operator,{action:'staffCreate',name:'QA Review Operator',email:'qa-review-operator@example.invalid',password,role:'support',permissions:[]});
 const role=await successful(operator,{action:'staffRoleCreate',name:'QA Review Operator',permissions:['reviewsModerateList','reviewApprove','cartRecoveryList']});
 try{
 await successful(operator,{action:'staffRoleAssign',staffId:account.id,roleId:role.id});await successful(ctx,{action:'login',email:'qa-review-operator@example.invalid',password});
 const read=await successful(ctx,{action:'reviewsModerateList',status:'hidden'});assert.ok(read.items.length>0);const id=read.items[0].id;
 assert.equal((await api(ctx,{action:'read'})).status(),403);assert.equal((await api(ctx,{action:'staffRead'})).status(),403);assert.equal((await api(ctx,{action:'reviewModerate',id,status:'hidden'})).status(),403);
 await successful(ctx,{action:'reviewModerate',id,status:'approved'});await successful(operator,{action:'reviewModerate',id,status:'hidden'});
 const bags=await successful(ctx,{action:'cartRecoveryList'});assert.ok(bags.items.every(x=>x.phone===null));assert.equal(bags.counts.contactable,0);assert.equal((await api(ctx,{action:'cartRecoveryPurge'})).status(),403);assert.equal((await api(ctx,{action:'cartRecoveryRemove',id:randomUUID()})).status(),403);
 const headers={Cookie:(await ctx.cookies()).map(c=>c.name+'='+c.value).join('; ')};assert.equal((await ctx.request.get('/api/tarot-egypt/payment-proof?reference=TE-O-0000000000000000',{headers})).status(),403);
 await successful(operator,{action:'staffRoleUpdate',id:role.id,name:'QA Review Operator',permissions:['reviewsModerateList']});assert.equal((await api(ctx,{action:'reviewsModerateList',status:'hidden'})).status(),401);
 await successful(ctx,{action:'login',email:'qa-review-operator@example.invalid',password});assert.equal((await api(ctx,{action:'reviewModerate',id,status:'approved'})).status(),403);
 pass('Granular operations: review read/approve/hide separated, saved bag contact redaction, destructive action denial, proof access denial, owner config isolation, role revocation');
 }finally{await ctx.close();await successful(operator,{action:'staffRoleAssign',staffId:account.id,roleId:null});await successful(operator,{action:'staffUpdate',id:account.id,active:false});await successful(operator,{action:'staffRoleDelete',id:role.id});}
}
