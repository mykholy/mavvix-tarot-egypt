import {productStock,type LiveProduct} from './live-model';
export const productCatalogFilters=['all','published','hidden','stocked','out','request','variants'] as const;
export type ProductCatalogFilter=typeof productCatalogFilters[number];
export function productCatalogMatches(p:LiveProduct,query:string,category:string,filter:ProductCatalogFilter){
 const needle=query.trim().toLowerCase();
 return (!category||p.category===category)&&(!needle||[p.id,p.sku??'',p.name.ar,p.name.en,...(p.variations?.items??[]).map(v=>v.sku)].some(x=>x.toLowerCase().includes(needle)))&&(filter==='all'||filter==='published'&&p.visible||filter==='hidden'&&!p.visible||filter==='stocked'&&p.visible&&!p.requestOnly&&productStock(p)>0||filter==='out'&&p.visible&&!p.requestOnly&&productStock(p)===0||filter==='request'&&!!p.requestOnly||filter==='variants'&&!!p.variations);
}
export function productCatalogMetrics(products:LiveProduct[]){
 return {total:products.length,published:products.filter(p=>p.visible).length,variable:products.filter(p=>p.variations).length,outOfStock:products.filter(p=>p.visible&&!p.requestOnly&&productStock(p)===0).length};
}
export type ProductCatalogMetrics=ReturnType<typeof productCatalogMetrics>;
