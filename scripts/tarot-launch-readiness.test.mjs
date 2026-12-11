import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogReadiness} from '../src/lib/tarot-egypt/launch-readiness.mjs';
test('readiness reports published catalog gaps without treating on-request items as unpriced sale inventory',()=>{
 const config={categories:[{id:'a',visible:true},{id:'b',visible:false}],products:[{category:'a',visible:true,image:null,price:null},{category:'b',visible:true,image:'img',price:100},{category:'a',visible:true,image:'img',price:null,requestOnly:true},{category:'a',visible:false,image:null,price:null},{category:'a',visible:true,image:'img',price:null,variations:{items:[{visible:true,price:500}]}}],services:[{visible:true,price:null},{visible:false,price:null},{visible:true,price:100}],blocks:[{visible:true,catalog:{category:'a'}},{visible:true,catalog:{category:'b'}},{visible:false,catalog:{category:'missing'}},{visible:true}]};
 assert.deepEqual(catalogReadiness(config),{missingImages:1,missingPrices:1,hiddenCategory:1,unpricedServices:1,emptyShowcases:1});
});
