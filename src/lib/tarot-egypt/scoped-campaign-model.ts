import {z} from 'zod';
import {campaignSchema,campaignsSchema} from './campaign-model';
import type {LiveConfig,LiveProduct} from './live-model';
export type CampaignPreviewProduct=Pick<LiveProduct,'id'|'name'|'image'|'price'|'requestOnly'|'illustrativeImage'|'stock'|'visible'>&{variations?:boolean|LiveProduct['variations']};
export type CampaignPreviewConfig=Pick<LiveConfig,'brand'|'primary'|'accent'|'surface'>&{products:CampaignPreviewProduct[];campaigns?:LiveConfig['campaigns']};
export const campaignItemsSchema=z.array(z.object({originalId:z.string().regex(/^[a-z0-9][a-z0-9-]{0,59}$/).nullable(),campaign:campaignSchema}).strict()).max(30).refine(items=>{
 const originals=items.flatMap(i=>i.originalId?[i.originalId]:[]);
 return new Set(originals).size===originals.length&&campaignsSchema.safeParse(items.map(i=>i.campaign)).success;
});
export type CampaignItem=z.infer<typeof campaignItemsSchema>[number];
export function campaignPreviewConfig(config:LiveConfig):CampaignPreviewConfig{
 const {brand,primary,accent,surface}=config;
 return {brand,primary,accent,surface,products:config.products.filter(p=>p.visible).map(p=>({id:p.id,name:p.name,image:p.image,price:p.price,requestOnly:p.requestOnly,illustrativeImage:p.illustrativeImage,stock:p.stock>0?1:0,visible:true,variations:!!p.variations}))};
}
