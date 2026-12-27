import {customCtaUrlSchema} from './cta-url';
import {z} from 'zod';
const copy=z.object({ar:z.string().trim().min(1).max(180),en:z.string().trim().min(1).max(180)}).strict();
const body=z.object({ar:z.string().trim().min(1).max(600),en:z.string().trim().min(1).max(600)}).strict();
const target=z.enum(['shop','sessions','contact','gifts']);
const cta=z.object({label:copy,target,customUrl:customCtaUrlSchema.optional()}).strict();
const schedule=z.object({start:z.iso.datetime().nullable(),end:z.iso.datetime().nullable()}).strict().refine(s=>!s.start||!s.end||Date.parse(s.start)<Date.parse(s.end),'End must follow start');
const banner=z.object({enabled:z.boolean(),message:copy,cta:cta.nullable(),schedule,style:z.enum(['gold','dark','ivory']),motion:z.boolean(),dismissible:z.boolean(),version:z.string().uuid()}).strict();
const popup=z.object({enabled:z.boolean(),title:copy,body,image:z.string().regex(/^[a-f0-9]{64}$/).nullable(),cta:cta.nullable(),schedule,delaySeconds:z.number().int().min(5).max(60),frequency:z.enum(['session','day','week']),pages:z.array(z.enum(['home','shop','products','collections','gifts','sessions','journal','campaigns'])).min(1).max(8).refine(a=>new Set(a).size===a.length),version:z.string().uuid()}).strict();
export const marketingSchema=z.object({banner:banner.optional(),popup:popup.optional()}).strict();
export type Marketing=z.infer<typeof marketingSchema>;
// The shared editor and scoped API use identical defaults for new configuration.
export const defaultMarketingBanner=(version:string):NonNullable<Marketing['banner']>=>({enabled:false,message:{ar:'مرحباً بكِ في متجرنا',en:'Welcome to our store'},cta:null,schedule:{start:null,end:null},style:'gold',motion:false,dismissible:true,version});
export const defaultMarketingPopup=(version:string):NonNullable<Marketing['popup']>=>({enabled:false,title:{ar:'اكتشفي المجموعة',en:'Discover the collection'},body:{ar:'شاهدي اختياراتنا الجديدة.',en:'Explore our curated collection.'},image:null,cta:{label:{ar:'اكتشفي المزيد',en:'Discover more'},target:'shop'},schedule:{start:null,end:null},delaySeconds:8,frequency:'session',pages:['home','shop'],version});
export function isScheduled(s:{start:string|null;end:string|null},now:number){return (!s.start||Date.parse(s.start)<=now)&&(!s.end||now<Date.parse(s.end))}
export function marketingImages(m:Marketing|undefined){return m?.popup?.image?[m.popup.image]:[]}
export function publicMarketing(m:Marketing|undefined,now=Date.now()):Marketing|undefined{if(!m)return;return {...(m.banner?.enabled&&isScheduled(m.banner.schedule,now)?{banner:m.banner}:{}),...(m.popup?.enabled&&isScheduled(m.popup.schedule,now)?{popup:m.popup}:{})}}
