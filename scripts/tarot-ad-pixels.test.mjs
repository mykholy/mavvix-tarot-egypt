import assert from 'node:assert/strict';
import {test} from 'node:test';
import {approvedPixels,renderAdLanding,landingHeaders,startPixel} from '../src/lib/tarot-egypt/ad-pixel-landing.mjs';

const env={TAROT_AD_LANDING_ENABLED:'1',TAROT_META_PIXEL_APPROVED:'1',TAROT_META_PIXEL_ID:'123456789',TAROT_TIKTOK_PIXEL_APPROVED:'1',TAROT_TIKTOK_PIXEL_ID:'ABCDEF1234567890',TAROT_SNAP_PIXEL_APPROVED:'1',TAROT_SNAP_PIXEL_ID:'12345678-1234-1234-1234-123456789abc'};
test('fail closed unless both approval and valid identifier exist',()=>{
 assert.deepEqual(approvedPixels({}),{});
 assert.deepEqual(approvedPixels({...env,TAROT_AD_LANDING_ENABLED:'0'}),{});
 assert.deepEqual(Object.keys(approvedPixels({...env,TAROT_META_PIXEL_APPROVED:'0',TAROT_SNAP_PIXEL_ID:'</script>'})),['tiktok']);
 assert.equal(Object.keys(approvedPixels(env)).length,3);
});
test('isolated bilingual HTML has no external script tags or default selected consent',()=>{
 const none=renderAdLanding('ar',{},'testnonce');
 assert.ok(!none.includes('<script')); assert.ok(none.includes('dir="rtl"'));
 const html=renderAdLanding('en',approvedPixels(env),'testnonce');
 assert.ok(html.includes('dir="ltr"'));assert.ok(html.includes('Continue without measurement'));
 assert.ok(!/<script[^>]*\bsrc=/i.test(html));assert.ok(!/<input[^>]+\bchecked/i.test(html));
 assert.ok(html.includes('history.replaceState(null,"",location.pathname)'));
 assert.ok(!renderAdLanding('en',{meta:'</script>'},'testnonce').includes('<script'));
 assert.ok(!landingHeaders('testnonce',false)['Content-Security-Policy'].includes('facebook.com'));
});
test('provider adapters use only explicit page events, no PII payload and do not initialize twice',()=>{
 for(const [key,id] of Object.entries(approvedPixels(env))){
   const w={},scripts=[],d={createElement:()=>({}),head:{appendChild:s=>scripts.push(s)}};
   assert.equal(startPixel(key,id,w,d),true);assert.equal(startPixel(key,id,w,d),false);
   assert.equal(scripts.length,1);assert.equal(scripts[0].referrerPolicy,'no-referrer');
   if(key==='meta')assert.deepEqual(w.fbq.queue,[['set','autoConfig',false,id],['init',id],['track','PageView']]);
   if(key==='tiktok')assert.deepEqual([...w.ttq],[['disableCookie'],['page']]);
   if(key==='snap')assert.deepEqual(w.snaptr.queue,[['init',id],['track','PAGE_VIEW']]);
 }
});
