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

import {createServer} from 'node:http';
import {updateSavedCopy,planSavedCopy} from './tarot-neutral-copy-apply.mjs';

test('owner API preview, revision guard, apply, preservation and logout',async()=>{
 const token='a'.repeat(64),session='tarot_egypt_admin='+token;
 let revision=7,config={slides:[{cta:{ar:'اكتشفي المتجر',en:'Explore'}}],products:[{price:123}],payment:{recipient:'test'}};
 const initial=structuredClone(config),actions=[];
 const server=createServer(async(req,res)=>{
  try{
   assert.equal(req.url,'/api/tarot-egypt');
   assert.equal(req.headers.origin,base);
   let raw='';for await(const chunk of req)raw+=chunk;
   const action=JSON.parse(raw);actions.push(action.action);
   res.setHeader('Content-Type','application/json');
   if(action.action==='login'){
    assert.equal(action.email,'qa@example.invalid');assert.equal(action.password,'fake-qa-password');
    res.setHeader('Set-Cookie',session+'; HttpOnly; Path=/');
    res.end(JSON.stringify({ok:true}));return;
   }
   assert.equal(req.headers.cookie,session);
   if(action.action==='read'){res.end(JSON.stringify({revision,config}));return;}
   if(action.action==='save'){assert.equal(action.revision,revision);config=action.config;revision++;res.end(JSON.stringify({revision,config,records:[]}));return;}
   assert.equal(action.action,'logout');res.end(JSON.stringify({ok:true}));
  }catch(error){res.statusCode=500;res.end(JSON.stringify({error:String(error)}));}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const opts={base,email:'qa@example.invalid',password:'fake-qa-password',report:()=>{}};
 try{
  const reports=[];await updateSavedCopy({...opts,report:value=>reports.push(value)});
  const preview=JSON.parse(reports[0]);assert.equal(preview.changes[0].before,'اكتشفي المتجر');assert.equal(preview.changes[0].after,'استكشاف المتجر');assert.equal(preview.plan,planSavedCopy(base,{revision,config}).plan);
  assert.deepEqual(actions.splice(0),['login','read','logout']);assert.deepEqual(config,initial);
  await assert.rejects(updateSavedCopy({...opts,expectedRevision:6,expectedPlan:preview.plan}),/Revision changed/);
  assert.deepEqual(actions.splice(0),['login','read','logout']);assert.deepEqual(config,initial);
  await assert.rejects(updateSavedCopy({...opts,expectedRevision:7,expectedPlan:'0'.repeat(64)}),/Plan changed/);
  assert.deepEqual(actions.splice(0),['login','read','logout']);assert.deepEqual(config,initial);
  await updateSavedCopy({...opts,expectedRevision:7,expectedPlan:preview.plan});
  assert.deepEqual(actions.splice(0),['login','read','save','read','logout']);
  assert.deepEqual(config,{...initial,slides:[{cta:{ar:'استكشاف المتجر',en:'Explore'}}]});
  await updateSavedCopy({...opts,expectedRevision:8,expectedPlan:planSavedCopy(base,{revision,config}).plan});
  assert.deepEqual(actions.splice(0),['login','read','logout']);
  await assert.rejects(updateSavedCopy({...opts,base:'https://example.invalid'}),/trusted origin/);
 }finally{await new Promise(resolve=>server.close(resolve));}
});

test('known customer-facing legacy phrases are neutralized only inside presentation settings',()=>{
 const config={sitePresentation:{headings:{booking:{ar:'اختاري الموعد المتاح',en:'Choose a time'},support:{ar:'اسألينا على واتساب',en:'Ask us'}}},products:[{name:{ar:'اختاري الموعد المتاح'}}]};
 const result=neutralizeSavedCopy(config);
 assert.deepEqual(result.changes,['sitePresentation.headings.booking.ar','sitePresentation.headings.support.ar']);
 assert.equal(result.config.sitePresentation.headings.booking.ar,'اختيار الموعد المتاح');
 assert.equal(result.config.sitePresentation.headings.support.ar,'الاستفسار عبر واتساب');
 assert.deepEqual(result.config.products,config.products);
});

test('banner copy changes without modifying popup, payment or customer data',()=>{
 const input={marketing:{banner:{title:{ar:'مرحباً بكِ في Love and Karma Spell'},cta:{ar:'اكتشفي المزيد'}},popup:{title:{ar:'اكتشفي المزيد'}}},payment:{title:{ar:'اكتشفي المزيد'}}};
 const {config,changes}=neutralizeSavedCopy(input);
 assert.deepEqual(changes,['marketing.banner.title.ar','marketing.banner.cta.ar']);
 assert.equal(config.marketing.banner.cta.ar,'استكشاف المزيد');
 assert.deepEqual(config.marketing.popup,input.marketing.popup);
 assert.deepEqual(config.payment,input.payment);
});