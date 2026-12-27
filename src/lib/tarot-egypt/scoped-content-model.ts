import {z} from 'zod';
import {loyaltyValueSchema} from './loyalty-model';
import {adPixelSettingsSchema} from './ad-pixel-settings';
import {productSetsSchema} from './product-set-model';
import {marketingSchema} from './marketing-model';
import {campaignItemsSchema} from './scoped-campaign-model';
import {lunarZodiacSchema} from './lunar-zodiac';
import {configSchema,faqSchema,zodiacSchema,articleSchema,blockSchema,slideSchema} from './live-model';
const revision=z.number().int().nonnegative(),id=faqSchema.shape.id,copy=faqSchema.omit({id:true}).strict();
const homeKind=z.enum(['slide','section']);
export const slideValueSchema=z.object({slides:configSchema.shape.slides,autoplay:z.boolean()}).strict();
export type SlideValue=z.infer<typeof slideValueSchema>;
export const scheduleValueSchema=z.object({week:configSchema.shape.week,exceptions:configSchema.shape.exceptions,step:configSchema.shape.step,bookingHorizon:configSchema.shape.bookingHorizon}).strict();
export type ScheduleValue=z.infer<typeof scheduleValueSchema>;
export const articleDraftSchema=articleSchema.pick({id:true,title:true,category:true,excerpt:true,body:true}).strict();
export type ArticleDraft=z.infer<typeof articleDraftSchema>;
export const articleBodySchema=articleSchema.pick({body:true,wysiwygBody:true}).strict();
export type ArticleBody=z.infer<typeof articleBodySchema>&Pick<z.infer<typeof articleSchema>,'richBody'>;
export const homeDraftSchema=blockSchema.pick({id:true,title:true,description:true}).strict();
export type HomeDraft=z.infer<typeof homeDraftSchema>;
export const contentActionSchema=z.discriminatedUnion('action',[
 z.object({action:z.literal('serviceRead')}).strict(),
 z.object({action:z.literal('serviceSave'),revision,rows:configSchema.shape.services}).strict(),
 z.object({action:z.literal('growthRead')}).strict(),
 z.object({action:z.literal('loyaltyRead')}).strict(),
 z.object({action:z.literal('loyaltySave'),revision,value:loyaltyValueSchema}).strict(),
 z.object({action:z.literal('adPixelRead')}).strict(),
 z.object({action:z.literal('adPixelSave'),revision,value:adPixelSettingsSchema}).strict(),
 z.object({action:z.literal('productSetRead')}).strict(),
 z.object({action:z.literal('productSetSave'),revision,value:productSetsSchema}).strict(),
 z.object({action:z.literal('marketingDisplayRead')}).strict(),
 z.object({action:z.literal('marketingDisplaySave'),revision,value:marketingSchema}).strict(),
 z.object({action:z.literal('campaignRead')}).strict(),
 z.object({action:z.literal('campaignSave'),revision,items:campaignItemsSchema}).strict(),
 z.object({action:z.literal('contentSlideRead')}).strict(),
 z.object({action:z.literal('contentSlideSave'),revision,value:slideValueSchema}).strict(),
 z.object({action:z.literal('scheduleRead')}).strict(),
 z.object({action:z.literal('scheduleSave'),revision,value:scheduleValueSchema}).strict(),
 z.object({action:z.literal('contentLunarRead')}).strict(),
 z.object({action:z.literal('contentLunarSave'),revision,value:lunarZodiacSchema}).strict(),
 z.object({action:z.literal('contentHomeRead')}).strict(),
 z.object({action:z.literal('contentHomeCreate'),revision,kind:homeKind,draft:homeDraftSchema}).strict(),
 z.object({action:z.literal('contentHomeDelete'),revision,kind:homeKind,id}).strict(),
 z.object({action:z.literal('contentHomeMediaEdit'),revision,kind:homeKind,id,image:slideSchema.shape.image}).strict(),
 z.object({action:z.literal('contentHomeReorder'),revision,kind:homeKind,ids:z.array(id).max(100).refine(ids=>new Set(ids).size===ids.length)}).strict(),
 z.object({action:z.literal('contentHomeTextEdit'),revision,id,kind:homeKind,copy:blockSchema.pick({title:true,description:true}).strict()}).strict(),
 z.object({action:z.literal('contentHomePublish'),revision,id,kind:homeKind,visible:z.boolean()}).strict(),
 z.object({action:z.literal('contentArticleRead')}).strict(),
 z.object({action:z.literal('contentArticleBodyRead'),id:articleSchema.shape.id}).strict(),
 z.object({action:z.literal('contentArticleBodyEdit'),revision,id:articleSchema.shape.id,copy:articleBodySchema}).strict(),
 z.object({action:z.literal('contentArticleMediaEdit'),revision,id:articleSchema.shape.id,image:articleSchema.shape.image}).strict(),
 z.object({action:z.literal('contentArticleDelete'),revision,id:articleSchema.shape.id}).strict(),
 z.object({action:z.literal('contentArticleCreate'),revision,draft:articleDraftSchema}).strict(),
 z.object({action:z.literal('contentArticleEdit'),revision,id:articleSchema.shape.id,copy:articleSchema.pick({title:true,excerpt:true}).strict()}).strict(),
 z.object({action:z.literal('contentArticlePublish'),revision,id:articleSchema.shape.id,visible:z.boolean()}).strict(),
 z.object({action:z.literal('contentFaqRead')}).strict(),
 z.object({action:z.literal('contentFaqCreate'),revision,id,copy}).strict(),
 z.object({action:z.literal('contentFaqEdit'),revision,id,copy}).strict(),
 z.object({action:z.literal('contentFaqDelete'),revision,id}).strict(),
 z.object({action:z.literal('contentZodiacRead')}).strict(),
 z.object({action:z.literal('contentZodiacEdit'),revision,id:zodiacSchema.shape.id,copy:zodiacSchema.pick({name:true,period:true,description:true,stone:true}).strict()}).strict()
]);
export type ContentAction=z.infer<typeof contentActionSchema>;
export type FaqRow=z.infer<typeof faqSchema>;

export type ZodiacRow=Pick<z.infer<typeof zodiacSchema>,'id'|'name'|'period'|'description'|'stone'>;

export type ArticleRow=Pick<z.infer<typeof articleSchema>,'id'|'title'|'excerpt'|'category'|'visible'|'image'>;

export type HomeRow=Pick<z.infer<typeof slideSchema>,'id'|'title'|'description'|'visible'|'image'>&{kind:'slide'|'section'};

