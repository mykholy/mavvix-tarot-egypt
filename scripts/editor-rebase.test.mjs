import test from 'node:test';
import assert from 'node:assert/strict';
import {rebaseEditorialConfig,sameEditorValue} from '../src/lib/tarot-egypt/editor-rebase.ts';
const seed=()=>({categories:[{id:'red',name:'Red',visible:true},{id:'blue',name:'Blue',visible:true}],articles:[{id:'a',body:'Old'}],products:[{id:'p',stock:7}],shipping:100});
test('retains concurrent stock/settings when saving a category',()=>{
 const base=seed(),draft=structuredClone(base),current=structuredClone(base);
 draft.categories[0].name='New';current.products[0].stock=6;current.shipping=120;
 const merged=rebaseEditorialConfig(base,draft,current);
 assert.deepEqual(merged,{...current,categories:draft.categories});
 assert.equal(base.categories[0].name,'Red');assert.equal(current.categories[0].name,'Red');
});
test('different edited categories merge; same row changes conflict',()=>{
 const base=seed(),draft=structuredClone(base),current=structuredClone(base);
 draft.categories[0].name='New';current.categories[1].visible=false;
 assert.deepEqual(rebaseEditorialConfig(base,draft,current).categories,[draft.categories[0],current.categories[1]]);
 current.categories[0].visible=false;
 assert.equal(rebaseEditorialConfig(base,draft,current),null);
});
test('does not reapply stale products, reorder, or concurrent deletion',()=>{
 const base=seed(),draft=structuredClone(base),current=structuredClone(base);
 draft.categories[0].name='New';draft.products[0].stock=3;
 assert.equal(rebaseEditorialConfig(base,draft,current),null);
 draft.products=structuredClone(base.products);current.categories.reverse();
 assert.equal(rebaseEditorialConfig(base,draft,current),null);
 current.categories.pop();assert.equal(rebaseEditorialConfig(base,draft,current),null);
});
test('article changes keep unrelated concurrent data, reject edits to same article',()=>{
 const base=seed(),draft=structuredClone(base),current=structuredClone(base);
 draft.articles[0].body='New';current.categories[0].visible=false;
 assert.deepEqual(rebaseEditorialConfig(base,draft,current),{...current,articles:draft.articles});
 current.articles[0].body='Someone else';assert.equal(rebaseEditorialConfig(base,draft,current),null);
});
test('sameEditorValue is structural, including missing keys and array order',()=>{
 assert.equal(sameEditorValue({ar:'a',en:'e'},{en:'e',ar:'a'}),true);
 assert.equal(sameEditorValue({ar:'a'},{ar:'a',en:undefined}),false);
 assert.equal(sameEditorValue([1,2],[2,1]),false);
});
test('local add is safe when the list is unchanged and unsafe when it changed',()=>{
 const base=seed(),draft=structuredClone(base),current=structuredClone(base);
 draft.categories.push({id:'green',name:'Green',visible:false});current.products[0].stock=1;
 assert.deepEqual(rebaseEditorialConfig(base,draft,current).categories,draft.categories);
 current.categories[1].visible=false;assert.equal(rebaseEditorialConfig(base,draft,current),null);
});

import {buildAdminChanges,applyAdminChanges,changedConfigScopes,scopedActionScopes,scopeRevisionSafe,sectionScope,rowScope,orderScope,mergeProduct} from '../src/lib/tarot-egypt/editor-rebase.ts';
const allowed=new Set(['categories','articles','products','shipping']);
test('owner changes contain only touched records, not the full catalog',()=>{
 const base=seed(),draft=structuredClone(base);draft.categories[0].name='Fresh';
 const changes=buildAdminChanges(base,draft);assert.equal(changes.length,1);assert.equal(changes[0].key,'categories');assert.equal(changes[0].id,'red');
 const current=structuredClone(base);current.products[0].stock=4;
 assert.deepEqual(applyAdminChanges(current,changes,allowed).config,{...current,categories:draft.categories});
});
test('concurrent independent category additions and removals are retained',()=>{
 const base=seed(),draft=structuredClone(base),current=structuredClone(base);
 draft.categories.push({id:'green',name:'Green'});current.categories.push({id:'pink',name:'Pink'});
 const merged=applyAdminChanges(current,buildAdminChanges(base,draft),allowed);
 assert.deepEqual(merged.config.categories.map(x=>x.id),['red','blue','pink','green']);
 draft.categories=base.categories.filter(x=>x.id!=='blue');current.categories=current.categories.filter(x=>x.id!=='red');
 assert.deepEqual(applyAdminChanges(current,buildAdminChanges(base,draft),allowed).config.categories.map(x=>x.id),['pink']);
});
test('owner product name can save after checkout without restoring stock',()=>{
 const base=seed();base.products[0].name='Old';
 const draft=structuredClone(base),current=structuredClone(base);
 draft.products[0].name='New';current.products[0].stock=6;
 assert.deepEqual(applyAdminChanges(current,buildAdminChanges(base,draft),allowed).config.products,[{id:'p',stock:6,name:'New'}]);
 draft.products[0].stock=9;
 assert.deepEqual(applyAdminChanges(current,buildAdminChanges(base,draft),allowed),{error:'conflict'});
 assert.equal(mergeProduct(base.products[0],{...base.products[0],name:'New'},current.products[0]).stock,6);
});
test('actual same article edits and destructive stale changes are rejected',()=>{
 const base=seed(),draft=structuredClone(base),current=structuredClone(base);
 draft.articles[0].body='Editor A';current.articles[0].body='Editor B';
 assert.deepEqual(applyAdminChanges(current,buildAdminChanges(base,draft),allowed),{error:'conflict'});
 draft.articles=[];assert.deepEqual(applyAdminChanges(current,buildAdminChanges(base,draft),allowed),{error:'conflict'});
});
test('list reorder is guarded against concurrent membership changes',()=>{
 const base=seed(),draft=structuredClone(base),current=structuredClone(base);
 draft.categories.reverse();current.categories.push({id:'pink',name:'Pink'});
 assert.deepEqual(applyAdminChanges(current,buildAdminChanges(base,draft),allowed),{error:'conflict'});
 assert.deepEqual(applyAdminChanges(base,buildAdminChanges(base,draft),allowed).config.categories,draft.categories);
});
test('scope marks isolate checkout stock, individual article and category rows',()=>{
 const base=seed(),current=structuredClone(base);current.products[0].stock=6;
 const marks=changedConfigScopes(base,current);
 assert.ok(marks.includes(rowScope('products','p')));assert.ok(marks.includes(sectionScope('products')));
 assert.ok(!marks.includes(orderScope('products')));assert.ok(!marks.includes(rowScope('categories','red')));
 const last=s=>marks.includes(s)?11:0;
 assert.equal(scopeRevisionSafe(10,11,10,scopedActionScopes({action:'catalogCategoryEditorSave',id:'red'}),last),true);
 assert.equal(scopeRevisionSafe(10,11,10,scopedActionScopes({action:'catalogProductEditorSave',id:'p'}),last),false);
});
test('publication checks the complete article row, not just its visible metadata',()=>{
 const base=seed(),current=structuredClone(base);current.articles[0].body='Updated';
 const last=s=>changedConfigScopes(base,current).includes(s)?21:0;
 assert.equal(scopeRevisionSafe(20,21,20,scopedActionScopes({action:'contentArticlePublish',id:'a'}),last),false);
 assert.equal(scopeRevisionSafe(20,21,20,scopedActionScopes({action:'catalogCategoryPublish',id:'red'}),last),true);
 assert.equal(scopeRevisionSafe(19,21,20,scopedActionScopes({action:'catalogCategoryPublish',id:'red'}),last),false);
 assert.equal(scopeRevisionSafe(20,21,20,scopedActionScopes({action:'catalogProductCsvApply'}),last),false);
});
test('scope marks retain deletions and order changes; unknown action is fail closed',()=>{
 const base=seed(),current=structuredClone(base);current.categories.shift();
 const marks=changedConfigScopes(base,current);
 assert.ok(marks.includes(rowScope('categories','red')));assert.ok(marks.includes(orderScope('categories')));
 assert.equal(scopeRevisionSafe(1,2,1,scopedActionScopes({action:'unknown'}),()=>0),false);
 assert.deepEqual(applyAdminChanges(base,[{kind:'value',key:'__proto__',before:{},after:{value:{}}}],allowed),{error:'invalid'});
});
