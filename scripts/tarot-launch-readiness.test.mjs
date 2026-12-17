import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogReadiness,paymentReadiness} from '../src/lib/tarot-egypt/launch-readiness.mjs';
test('readiness reports published catalog gaps without treating on-request items as unpriced sale inventory',()=>{
 const config={categories:[{id:'a',visible:true},{id:'b',visible:false}],products:[{category:'a',visible:true,image:null,price:null},{category:'b',visible:true,image:'img',price:100},{category:'a',visible:true,image:'img',price:null,requestOnly:true},{category:'a',visible:false,image:null,price:null},{category:'a',visible:true,image:'img',price:null,variations:{items:[{visible:true,price:500}]}}],services:[{visible:true,price:null},{visible:false,price:null},{visible:true,price:100}],blocks:[{visible:true,catalog:{category:'a'}},{visible:true,catalog:{category:'b'}},{visible:false,catalog:{category:'missing'}},{visible:true}]};
 assert.deepEqual(catalogReadiness(config),{missingImages:1,missingPrices:1,hiddenCategory:1,unpricedServices:1,emptyShowcases:1});
});

test('payment readiness supports Vodafone Cash alone and never treats missing or invalid destinations as configured',()=>{
 const config={whatsapp:'',payment:{whatsapp:false,instapay:false,instapayAddress:'',vodafoneCash:true,vodafoneCashNumber:'01012345678',proofEnabled:true}};
 assert.deepEqual(paymentReadiness(config),{whatsapp:false,instapay:false,vodafoneCash:true,invalid:0,proofEnabled:true,ready:true});
 assert.equal(paymentReadiness({...config,payment:{...config.payment,instapay:true}}).ready,false);
 assert.equal(paymentReadiness({...config,payment:{...config.payment,vodafoneCashNumber:'123'}}).ready,false);
 assert.equal(paymentReadiness({...config,payment:undefined}).ready,false);
 assert.equal(paymentReadiness({...config,payment:{...config.payment,vodafoneCash:false,instapay:true,instapayAddress:'qa@instapay'}}).ready,true);
});

test('legacy proof setting follows admin default and explicit false remains disabled',()=>{const config={whatsapp:'',payment:{whatsapp:false,instapay:false,instapayAddress:''}};assert.equal(paymentReadiness(config).proofEnabled,true);assert.equal(paymentReadiness({...config,payment:{...config.payment,proofEnabled:false}}).proofEnabled,false);});
