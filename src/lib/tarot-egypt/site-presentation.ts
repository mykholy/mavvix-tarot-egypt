import {z} from 'zod';
export const navigationKeys=['home','shop','gifts','sessions','journal','guide','about','track','account'] as const;
export const pageKeys=['shop','gifts','sessions','journal','guide','about','faq','contact','track','privacy','terms'] as const;
export type NavigationKey=typeof navigationKeys[number];
export type PageKey=typeof pageKeys[number];
const copy=(ar:string,en:string)=>({ar,en});
const navCopy=z.object({ar:z.string().trim().min(1).max(32),en:z.string().trim().min(1).max(32)}).strict();
const titleCopy=z.object({ar:z.string().trim().min(1).max(180),en:z.string().trim().min(1).max(180)}).strict();
export const sitePresentationSchema=z.object({navigation:z.array(z.object({key:z.enum(navigationKeys),label:navCopy,visible:z.boolean()}).strict()).length(navigationKeys.length).refine(items=>new Set(items.map(x=>x.key)).size===navigationKeys.length&&items.every(x=>!['home','shop','sessions','track','account'].includes(x.key)||x.visible),'Required navigation links must remain visible'),headings:z.partialRecord(z.enum(pageKeys),titleCopy)}).strict();
export type SitePresentation=z.infer<typeof sitePresentationSchema>;
export function defaultNavigation():SitePresentation['navigation']{const labels=[copy('الرئيسية','Home'),copy('المتجر','Shop'),copy('الهدايا','Gifts'),copy('الجلسات','Sessions'),copy('المجلة','Journal'),copy('الأبراج والدليل','Zodiac & guide'),copy('عنّا','About'),copy('تتبع الطلب','Track'),copy('حسابي','My account')];return navigationKeys.map((key,i)=>({key,label:labels[i],visible:true}));}
export function navigationLinks(value:SitePresentation|undefined,locale:'ar'|'en',includeHidden=false){return (value?.navigation??defaultNavigation()).filter(x=>includeHidden||x.visible).map(x=>[x.key==='home'?'':x.key,x.label[locale]]);}
export function pageHeading(value:SitePresentation|undefined,key:PageKey,locale:'ar'|'en',fallback:string){return value?.headings[key]?.[locale]??fallback;}
