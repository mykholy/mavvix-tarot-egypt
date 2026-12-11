export async function fulfilmentPermissionsAcceptance({operator,browser,base,successful,api,assert,pass,randomUUID,refundRef,refundBody}){
 const password=randomUUID()+randomUUID(),ctx=await browser.newContext({baseURL:base,extraHTTPHeaders:{'X-Real-IP':'192.0.2.215'}});
 const account=await successful(operator,{action:'staffCreate',name:'QA Fulfilment Operator',email:'qa-fulfilment-operator@example.invalid',password,role:'support',permissions:[]});
 const role=await successful(operator,{action:'staffRoleCreate',name:'QA Fulfilment Operator',permissions:['orderRead','financeRead','shipmentRead','shipmentDispatch','refundRead']});
 const login=()=>successful(ctx,{action:'login',email:'qa-fulfilment-operator@example.invalid',password});
 try{await successful(operator,{action:'staffRoleAssign',staffId:account.id,roleId:role.id});await login();
 const dispatch={action:'shipmentRecord',reference:refundRef,event:{status:'dispatched',carrier:'QA Courier',trackingCode:'QA-REFUND'}};
 const shipment=await successful(ctx,dispatch);assert.equal(shipment.events.length,1);assert.equal(shipment.events[0].status,'dispatched');assert.equal((await api(ctx,{action:'shipmentRecord',reference:refundRef,event:{status:'returned'}})).status(),403);assert.equal((await api(ctx,refundBody)).status(),403);
 assert.equal((await successful(ctx,{action:'refundRead',reference:refundRef})).eligible,false);assert.equal((await api(ctx,{action:'read'})).status(),403);
 await successful(operator,{action:'staffRoleUpdate',id:role.id,name:'QA Fulfilment Operator',permissions:['orderRead','financeRead','shipmentRead','shipmentReturn','refundRead']});assert.equal((await api(ctx,{action:'shipmentRead',reference:refundRef})).status(),401);await login();assert.equal((await api(ctx,dispatch)).status(),403);
 const returned=await successful(ctx,{action:'shipmentRecord',reference:refundRef,event:{status:'returned'}});assert.equal(returned.events.at(-1).status,'returned');assert.equal((await successful(ctx,{action:'refundRead',reference:refundRef})).eligible,true);assert.equal((await api(ctx,refundBody)).status(),403);
 pass('Fulfilment permissions: independent dispatch/return actions, read-only refund, forbidden owner snapshot and revoked session');
 }finally{await ctx.close();await successful(operator,{action:'staffRoleAssign',staffId:account.id,roleId:null});await successful(operator,{action:'staffUpdate',id:account.id,active:false});await successful(operator,{action:'staffRoleDelete',id:role.id});}
}
