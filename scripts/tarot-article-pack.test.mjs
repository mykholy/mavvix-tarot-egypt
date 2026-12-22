import test from 'node:test';
import assert from 'node:assert/strict';
import {articlePack,eligibleArticles,enrichArticles} from './tarot-article-pack.mjs';
test('editorial pack enriches exact unedited bilingual entries, adds images, and is idempotent',()=>{
 const originals=articlePack.map(e=>({id:e.id,visible:true,body:e.baseline,title:{ar:'عنوان',en:'Title'},image:null}));
 const custom={...originals[0],id:'custom'},edited={...originals[1],body:{ar:'مالك',en:'Owner edits'}},formatted={...originals[2],wysiwygBody:{ar:[{insert:'نص\n'}],en:[]}},hidden={...originals[3],visible:false};
 const config={articles:[custom,edited,formatted,hidden,...originals.slice(4)],products:[{id:'protected'}]};
 const images=Object.fromEntries(articlePack.map(e=>[e.art,'a'.repeat(64)]));
 assert.equal(eligibleArticles(config).length,4);
 const after=enrichArticles(config,images);
 assert.deepEqual(after.articles.slice(0,4),config.articles.slice(0,4));assert.deepEqual(after.products,config.products);
 for(const row of after.articles.slice(4))for(const locale of ['ar','en']){
  assert.ok(row.body[locale].length<=3000&&row.body[locale].split(/\s+/).length>=90);
  assert.equal(row.wysiwygBody[locale].filter(op=>op.attributes?.header===2).length,4);
  assert.equal(row.wysiwygBody[locale].filter(op=>typeof op.insert==='object').length,1);
  assert.equal(row.wysiwygBody[locale].at(-1).insert.endsWith('\n'),true);
 }
 assert.deepEqual(enrichArticles(after,images),after);
 const full=enrichArticles({articles:originals},images);assert.equal(full.articles.length,8);
 assert.ok(full.articles.every(a=>a.wysiwygBody.ar.length&&a.wysiwygBody.en.length));
 assert.throws(()=>enrichArticles({articles:originals},{}),/Missing validated/);
});
