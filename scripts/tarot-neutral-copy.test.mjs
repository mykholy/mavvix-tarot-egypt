import test from 'node:test';
import assert from 'node:assert/strict';
import {neutralizeSavedCopy} from './tarot-neutral-copy.mjs';
test('only exact Arabic presentation strings change; planner is idempotent',()=>{
 const source={slides:[{cta:{ar:'اكتشفي المتجر',en:'Explore'}}],blocks:[{title:{ar:'تابعي طلبك',en:'Track'},body:{ar:'نص مخصص: اكتشفي المتجر',en:'Custom'}}],products:[{title:{ar:'اكتشفي المتجر'},price:123}],payment:{recipient:'qa'},sitePresentation:{headings:{contact:{ar:'تواصلي معنا',en:'Contact'}}}};
 const {config,changes}=neutralizeSavedCopy(source);
 assert.equal(changes.length,3);
 assert.equal(config.slides[0].cta.ar,'استكشاف المتجر');
 assert.equal(config.blocks[0].body.ar,source.blocks[0].body.ar);
 assert.deepEqual(config.products,source.products);
 assert.deepEqual(config.payment,source.payment);
 assert.equal(config.slides[0].cta.en,'Explore');
 assert.equal(source.slides[0].cta.ar,'اكتشفي المتجر');
 assert.deepEqual(neutralizeSavedCopy(config),{config,changes:[]});
});
