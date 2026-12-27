import {customCtaUrlSchema} from './cta-url';
import {z} from 'zod';
import {wysiwygSchema,wysiwygImages} from './wysiwyg-model';
const id=z.string().regex(/^[a-z0-9][a-z0-9-]{0,59}$/);
const title=z.object({ar:z.string().trim().min(1).max(180),en:z.string().trim().min(1).max(180)}).strict();
const text=z.object({ar:z.string().trim().max(3000),en:z.string().trim().max(3000)}).strict();
const img=z.string().regex(/^[a-f0-9]{64}$/).nullable();
export const campaignTarget=z.enum(['shop','sessions','contact','gifts']);
const cta=z.object({label:title,target:campaignTarget,customUrl:customCtaUrlSchema.optional()}).strict();
const section=z.object({id,title,body:text,content:wysiwygSchema.optional(),image:img,layout:z.enum(['text','image-start','image-end','banner']),cta:cta.nullable()}).strict();
export const campaignSchema=z.object({id,title,description:text,seoTitle:title,seoDescription:text,hero:img,cta,sections:z.array(section).max(12).refine(a=>new Set(a.map(s=>s.id)).size===a.length),products:z.array(id).max(12).refine(a=>new Set(a).size===a.length),published:z.boolean(),indexable:z.boolean()}).strict().superRefine((c,ctx)=>{if(c.published&&(!c.hero||!c.description.ar||!c.description.en||!c.seoDescription.ar||!c.seoDescription.en||c.sections.some(s=>s.layout!=='text'&&!s.image)))ctx.addIssue({code:'custom',message:'Published campaign requires bilingual copy, SEO description, hero and layout images'});});
export const campaignsSchema=z.array(campaignSchema).max(30).refine(a=>new Set(a.map(c=>c.id)).size===a.length);
export type Campaign=z.infer<typeof campaignSchema>;
export type CampaignSection=Campaign['sections'][number];
export const campaignImages=(c:Campaign)=>[c.hero,...c.sections.flatMap(s=>[s.image,...wysiwygImages(s.content)])];

export const campaignDefaultCta=()=>({label:{ar:'اكتشفي المزيد',en:'Discover more'},target:'shop' as const});
export function campaignDraft(id:string):Campaign{return {id,title:{ar:'حملة جديدة',en:'New campaign'},description:{ar:'',en:''},seoTitle:{ar:'حملة جديدة',en:'New campaign'},seoDescription:{ar:'',en:''},hero:null,cta:campaignDefaultCta(),sections:[],products:[],published:false,indexable:false};}
export function campaignSectionDraft(id:string):CampaignSection{return {id,title:{ar:'قسم جديد',en:'New section'},body:{ar:'',en:''},image:null,layout:'text',cta:null};}
