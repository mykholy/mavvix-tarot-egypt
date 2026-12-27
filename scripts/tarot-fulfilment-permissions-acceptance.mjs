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
 const filtered=await successful(ctx,{action:'staffOrderList',query:refundRef,delivery:'returned'});assert.equal(filtered.rows[0].reference,refundRef);assert.equal(filtered.rows[0].delivery,'returned');assert.ok(!('name'in filtered.rows[0])&&!('phone'in filtered.rows[0])&&!('city'in filtered.rows[0]));
 assert.equal((await api(ctx,{action:'staffOrderExport',query:refundRef})).status(),403);
 await successful(operator,{action:'staffRoleUpdate',id:role.id,name:'QA order read only',permissions:['orderRead']});await login();
 const restricted=await successful(ctx,{action:'staffOrderList',query:refundRef});assert.equal(restricted.rows[0].reference,refundRef);assert.ok(!('name'in restricted.rows[0])&&!('payment'in restricted.rows[0])&&!('delivery'in restricted.rows[0]));assert.ok(!('value'in restricted.metrics)&&!('delivered'in restricted.metrics));
 for(const patch of [{payment:'verified'},{delivery:'returned'},{sort:'valueHigh'}])assert.equal((await api(ctx,{action:'staffOrderList',...patch})).status(),403);
 assert.equal((await api(ctx,{action:'ownerOrderList'})).status(),403);
 const pg=await ctx.newPage();await pg.goto('/en/admin?section=orders');await pg.getByLabel('Order reference',{exact:true}).fill(refundRef);await pg.getByRole('button',{name:'Search',exact:true}).click();await pg.getByText(refundRef,{exact:true}).first().waitFor();await pg.getByLabel('Order status',{exact:true}).waitFor();await pg.getByLabel('From date (Cairo)',{exact:true}).waitFor();assert.equal(await pg.getByLabel('Payment',{exact:true}).count(),0);assert.equal(await pg.getByLabel('Delivery',{exact:true}).count(),0);assert.equal(await pg.getByRole('button',{name:'Export CSV',exact:true}).count(),0);await pg.close();
 await successful(operator,{action:'staffRoleUpdate',id:role.id,name:'QA order export',permissions:['orderRead','financeRead','shipmentRead','orderExport']});await login();
 const exported=await successful(ctx,{action:'staffOrderExport',query:refundRef});assert.equal(exported.rows[0].reference,refundRef);assert.ok(!('name'in exported.rows[0])&&!('phone'in exported.rows[0])&&!('city'in exported.rows[0]));
 pass('Shared orders register: scoped filters, hidden financial/shipment filters and metrics, safe export and owner endpoint denial');
 pass('Fulfilment permissions: independent dispatch/return actions, read-only refund, forbidden owner snapshot and revoked session');
 }finally{await ctx.close();await successful(operator,{action:'staffRoleAssign',staffId:account.id,roleId:null});await successful(operator,{action:'staffUpdate',id:account.id,active:false});await successful(operator,{action:'staffRoleDelete',id:role.id});}
}
