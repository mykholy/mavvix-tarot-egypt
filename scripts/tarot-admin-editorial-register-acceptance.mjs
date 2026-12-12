export async function adminEditorialRegisterAcceptance({admin,operator,a,successful,assert,pass}){
 const before=await successful(operator,{action:'read'});await admin.goto(a);
 for(const [section,rows,title] of [['Articles',before.config.articles,'title'],['FAQ',before.config.faq,'question'],['Zodiac',before.config.zodiac,'name']]){
  if(!rows?.length)continue;await admin.getByRole('button',{name:section,exact:true}).click();await admin.getByRole('button',{name:'Edit '+rows[0][title].en,exact:true}).click();await admin.getByRole('button',{name:'Back to register',exact:true}).waitFor();assert.equal(await admin.locator('article').count(),1);await admin.getByRole('button',{name:'Back to register',exact:true}).click();assert.equal(await admin.locator('article').count(),0);
 }
 assert.equal((await successful(operator,{action:'read'})).revision,before.revision);await admin.goto(a);pass('Editorial registers: one selected editor and navigation without mutation');
}
