import {z} from 'zod';
const slug=z.string().regex(/^[a-z0-9][a-z0-9-]{0,59}$/);
const amount=z.number().int().min(0).max(100000000);
export const couponSchema=z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9_-]{1,39}$/);
export const promotionRuleSchema=z.object({
 id:z.uuid(),name:z.object({ar:z.string().trim().min(1).max(120),en:z.string().trim().min(1).max(120)}).strict(),
 active:z.boolean(),code:couponSchema.nullable(),scope:z.enum(['cart','category','product']),targets:z.array(slug).max(100).refine(x=>new Set(x).size===x.length),
 mode:z.enum(['percent','fixed']),value:z.number().int().min(1).max(100000000),
 minSubtotal:amount,maxDiscount:amount.nullable(),maxUses:z.number().int().min(1).max(1000000).nullable(),
 startsAt:z.iso.datetime().nullable(),endsAt:z.iso.datetime().nullable()
}).strict().superRefine((p,ctx)=>{
 if(p.mode==='percent'&&p.value>100)ctx.addIssue({code:'custom',message:'Percentage exceeds 100'});
 if(p.scope==='cart'?p.targets.length!==0:p.targets.length===0)ctx.addIssue({code:'custom',message:'Invalid discount target'});
 if(p.startsAt&&p.endsAt&&Date.parse(p.startsAt)>=Date.parse(p.endsAt))ctx.addIssue({code:'custom',message:'Invalid promotion schedule'});
});
export const promotionSettingsSchema=z.object({enabled:z.boolean(),rules:z.array(promotionRuleSchema).max(100).refine(r=>new Set(r.map(x=>x.id)).size===r.length&&new Set(r.flatMap(x=>x.code?[x.code]:[])).size===r.filter(x=>x.code).length)}).strict();
export type PromotionRule=z.infer<typeof promotionRuleSchema>;
export type PromotionSettings=z.infer<typeof promotionSettingsSchema>;
export type PromotionQuote={subtotal:number;discount:number;netSubtotal:number;shipping:number|null;total:number|null;promotion:{id:string;name:{ar:string;en:string};codeApplied:boolean}|null};
type Line={id:string;category:string;quantity:number;unitPrice:number;reservedStock:boolean};
export function pricePromotion(settings:PromotionSettings|undefined,lines:Line[],shipping:number|null,code:string|undefined,uses:(id:string)=>number,now=Date.now()):PromotionQuote|{error:'couponUnavailable'}{
 const subtotal=lines.reduce((n,x)=>n+x.quantity*x.unitPrice,0);
 const rules=settings?.enabled?settings.rules:[];
 const eligible=rules.flatMap(r=>{
 if(!r.active||r.code!==null&&r.code!==code||r.startsAt&&Date.parse(r.startsAt)>now||r.endsAt&&Date.parse(r.endsAt)<=now||subtotal<r.minSubtotal||r.maxUses!==null&&uses(r.id)>=r.maxUses)return [];
 // Request-only items cannot receive advertised discounts until availability is verified.
 const eligibleAmount=lines.filter(x=>x.reservedStock&&(r.scope==='cart'||r.targets.includes(r.scope==='category'?x.category:x.id))).reduce((n,x)=>n+x.quantity*x.unitPrice,0);
 const raw=r.mode==='percent'?Math.floor(eligibleAmount*r.value/100):r.value;
 const discount=Math.min(eligibleAmount,raw,r.maxDiscount??Number.MAX_SAFE_INTEGER);
 return discount>0?[{r,discount}]:[];
 });
 if(code&&!eligible.some(x=>x.r.code===code))return {error:'couponUnavailable'};
 eligible.sort((a,b)=>b.discount-a.discount||Number(b.r.code!==null)-Number(a.r.code!==null)||a.r.id.localeCompare(b.r.id));
 const best=eligible[0],discount=best?.discount??0,netSubtotal=subtotal-discount;
 return {subtotal,discount,netSubtotal,shipping,total:shipping===null?null:netSubtotal+shipping,promotion:best?{id:best.r.id,name:best.r.name,codeApplied:best.r.code!==null}:null};
}
