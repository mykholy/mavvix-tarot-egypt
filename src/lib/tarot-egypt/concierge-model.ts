import {productStock,type LiveConfig,type LiveProduct} from './live-model';
export function conciergePrice(p:LiveProduct){
 if(!p.variations)return p.price;
 const prices=p.variations.items.filter(v=>v.visible&&(p.requestOnly||v.stock>0)).map(v=>v.price);
 return prices.length?Math.min(...prices):null;
}
export function conciergeProducts(config:LiveConfig,category:string,budget:number|null){
 return config.products.filter(p=>{const price=conciergePrice(p);return p.visible&&(p.requestOnly||productStock(p)>0)&&(!category||p.category===category)&&price!==null&&(budget===null||price<=budget)})
 .sort((a,b)=>Number(!!b.featured)-Number(!!a.featured)||a.id.localeCompare(b.id)).slice(0,6);
}
