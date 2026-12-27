import {z} from 'zod';
import type {LiveProduct} from './live-model';
const slug=z.string().regex(/^[a-z0-9][a-z0-9-]{0,59}$/);
const title=z.object({ar:z.string().trim().min(1).max(180),en:z.string().trim().min(1).max(180)}).strict();
const description=z.object({ar:z.string().trim().max(600),en:z.string().trim().max(600)}).strict();
const set=z.object({id:slug,title,description,active:z.boolean(),products:z.array(slug).min(2).max(6).refine(a=>new Set(a).size===a.length)}).strict();
export const productSetsSchema=z.array(set).max(30).refine(a=>new Set(a.map(x=>x.id)).size===a.length);
export type ProductSet=z.infer<typeof set>;
export function eligibleSetProduct(p:LiveProduct){return p.visible&&!p.variations&&!p.requestOnly&&!p.illustrativeImage&&p.price!==null&&p.stock>0&&!!p.image}
export function resolveSet(s:ProductSet,products:LiveProduct[]){const list=s.products.map(id=>products.find(p=>p.id===id&&eligibleSetProduct(p)));return list.every((p):p is LiveProduct=>!!p)?list:[];}

/** Only the information necessary for the shared set editor; no full product data. */
export type SetProductView=Pick<LiveProduct,'id'|'name'|'image'|'price'>&{eligible:boolean};
export function projectSetProducts(products:LiveProduct[],sets:ProductSet[]):SetProductView[]{
 const referenced=new Set(sets.flatMap(s=>s.products));
 return products.filter(p=>eligibleSetProduct(p)||referenced.has(p.id)).map(p=>({id:p.id,name:p.name,image:p.image,price:p.price,eligible:eligibleSetProduct(p)}));
}
