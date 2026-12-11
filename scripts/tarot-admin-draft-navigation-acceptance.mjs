export async function adminDraftNavigationAcceptance({admin,operator,a,successful,assert,pass}){
 const before=await successful(operator,{action:'read'});
 await admin.goto(a);await admin.getByRole('button',{name:'Brand & content',exact:true}).click();const brand=admin.getByRole('group',{name:'Brand name',exact:true}).getByRole('textbox',{name:'English',exact:true});await brand.fill('QA unsaved draft');
 const language=admin.locator('aside a[href="/ar/tarot-egypt/admin"]');const website=admin.locator('aside a[href="/en/tarot-egypt"]');assert.equal(await website.getAttribute('target'),'_blank');
 for(const trigger of [language,admin.locator('aside').getByRole('button',{name:'Logout',exact:true})]){const dialog=admin.waitForEvent('dialog');const click=trigger.click();const warning=await dialog;assert.equal(warning.message(),'Discard unsaved changes?');await warning.dismiss();await click;assert.equal(await brand.inputValue(),'QA unsaved draft');assert.equal((await successful(operator,{action:'read'})).revision,before.revision);}
 const dialog=admin.waitForEvent('dialog');const click=admin.getByRole('button',{name:'Refresh',exact:true}).click();await (await dialog).accept();await click;await admin.getByRole('button',{name:'Save changes',exact:true}).waitFor({state:'hidden'});assert.equal(await brand.inputValue(),before.config.brand.en);await admin.goto(a);
 pass('Admin draft navigation: preview opens separately, cancelled language/logout preserve unsaved draft and refresh discard restores saved data');
}
