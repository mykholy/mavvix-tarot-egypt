import type {LiveProduct} from './live-model';
/** Preserve canonical product/variant IDs and every existing explicit SKU. */
export function fillMissingProductSkus(products:LiveProduct[]):LiveProduct[]{
 const used=new Set(products.flatMap(p=>[...(p.sku?[p.sku.toLowerCase()]:[]),...(p.variations?.items??[]).map(v=>v.sku.toLowerCase())]));
 return products.map(p=>{if(p.sku)return p;const prefix='P-'+p.id;let sku=prefix,n=2;while(used.has(sku.toLowerCase()))sku=prefix+'-'+n++;used.add(sku.toLowerCase());return {...p,sku};});
}
