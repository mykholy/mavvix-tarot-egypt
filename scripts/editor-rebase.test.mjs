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
