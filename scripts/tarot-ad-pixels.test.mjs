import assert from 'node:assert/strict';
import {test} from 'node:test';
import {approvedPixels,runtimePixels,renderAdLanding,landingHeaders,startPixel} from '../src/lib/tarot-egypt/ad-pixel-landing.mjs';

const settings={enabled:true,meta:{id:'123456789',enabled:true,approved:true},tiktok:{id:'ABCDEF1234567890',enabled:true,approved:true},snap:{id:'12345678-1234-1234-1234-123456789abc',enabled:true,approved:true}};
test('fail closed unless both approval and valid identifier exist',()=>{
 assert.deepEqual(approvedPixels(undefined),{});
 assert.deepEqual(approvedPixels({...settings,enabled:false}),{});
 assert.deepEqual(approvedPixels(settings,true),{});
 assert.deepEqual(Object.keys(approvedPixels({...settings,meta:{...settings.meta,approved:false},snap:{...settings.snap,id:'</script>'}})),['tiktok']);
 assert.equal(Object.keys(approvedPixels(settings)).length,3);
});
test('isolated bilingual HTML has no external script tags or default selected consent',()=>{
 const none=renderAdLanding('ar',{},'testnonce');
 assert.ok(!none.includes('<script')); assert.ok(none.includes('dir="rtl"'));
 const html=renderAdLanding('en',approvedPixels(settings),'testnonce');
 assert.ok(html.includes('dir="ltr"'));assert.ok(html.includes('Continue without measurement'));
 assert.ok(!/<script[^>]*\bsrc=/i.test(html));assert.ok(!/<input[^>]+\bchecked/i.test(html));
 assert.ok(html.includes('history.replaceState(null,"",location.pathname)'));
 assert.ok(!renderAdLanding('en',{meta:'</script>'},'testnonce').includes('<script'));
 assert.ok(!landingHeaders('testnonce',false)['Content-Security-Policy'].includes('facebook.com'));
});
test('provider adapters use only explicit page events, no PII payload and do not initialize twice',()=>{
 for(const [key,id] of Object.entries(approvedPixels(settings))){
   const w={},scripts=[],d={createElement:()=>({}),head:{appendChild:s=>scripts.push(s)}};
   assert.equal(startPixel(key,id,w,d),true);assert.equal(startPixel(key,id,w,d),false);
   assert.equal(scripts.length,1);assert.equal(scripts[0].referrerPolicy,'no-referrer');
   if(key==='meta')assert.deepEqual(w.fbq.queue,[['set','autoConfig',false,id],['init',id],['track','PageView']]);
   if(key==='tiktok')assert.deepEqual([...w.ttq],[['disableCookie'],['page']]);
   if(key==='snap')assert.deepEqual(w.snaptr.queue,[['init',id],['track','PAGE_VIEW']]);
 }
});

test('preview excludes SDK and IDs; custom text is escaped',()=>{const html=renderAdLanding('en',approvedPixels(settings),'testnonce',{brand:'<script>alert(1)</script>',heading:'<img src=x>',preview:true});assert.ok(!html.includes('<script'));assert.ok(!html.includes(settings.meta.id));assert.ok(html.includes('&lt;img src=x&gt;'));assert.ok(html.includes('Owner preview'));});

test('runtime gate fails closed independently of saved owner approval',()=>{assert.deepEqual(runtimePixels(settings),{});assert.deepEqual(runtimePixels(settings,{runtimeApproved:false}),{});for(const option of ['kill','signedIn','preview'])assert.deepEqual(runtimePixels(settings,{runtimeApproved:true,[option]:true}),{});assert.deepEqual(runtimePixels(settings,{runtimeApproved:true}),approvedPixels(settings));const html=renderAdLanding('en',runtimePixels(settings),'nonce');assert.ok(!html.includes('<script'));assert.ok(!html.includes(settings.meta.id));});
