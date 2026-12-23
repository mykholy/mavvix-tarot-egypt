import {customCtaUrlSchema} from './cta-url';
import {z} from 'zod';
export const navigationKeys=['home','shop','gifts','sessions','journal','guide','about','track','account'] as const;
export const pageKeys=['shop','gifts','sessions','journal','guide','about','faq','contact','track','privacy','terms'] as const;
export type NavigationKey=typeof navigationKeys[number];
export type PageKey=typeof pageKeys[number];
const copy=(ar:string,en:string)=>({ar,en});
const navCopy=z.object({ar:z.string().trim().min(1).max(32),en:z.string().trim().min(1).max(32)}).strict();
const titleCopy=z.object({ar:z.string().trim().min(1).max(180),en:z.string().trim().min(1).max(180)}).strict();
export const footerCopyKeys=["explore","care","help","whatsapp","faq","contact","privacy","terms","copyright"] as const;
export type FooterCopyKey=typeof footerCopyKeys[number];
const footerCopySchema=z.partialRecord(z.enum(footerCopyKeys),z.object({ar:z.string().trim().max(80),en:z.string().trim().max(80)}).strict());
export const defaultFooterCopy:Record<FooterCopyKey,{ar:string;en:string}>={explore:copy("استكشاف المتجر","Explore"),care:copy("خدمة العملاء","Customer care"),help:copy("نحن هنا لمساعدتك","Here to help"),whatsapp:copy("التواصل عبر واتساب","Chat on WhatsApp"),faq:copy("الأسئلة الشائعة","FAQ"),contact:copy("التواصل معنا","Contact us"),privacy:copy("الخصوصية","Privacy"),terms:copy("الشروط","Terms"),copyright:copy("جميع الحقوق محفوظة","All rights reserved")};
export function footerLabel(value:SitePresentation|undefined,key:FooterCopyKey,locale:'ar'|'en'){return value?.footerCopy?.[key]?.[locale]?.trim()||defaultFooterCopy[key][locale];}
export const sitePresentationSchema=z.object({footerCopy:footerCopySchema.optional(),navigation:z.array(z.object({key:z.enum(navigationKeys),label:navCopy,visible:z.boolean()}).strict()).length(navigationKeys.length).refine(items=>new Set(items.map(x=>x.key)).size===navigationKeys.length&&items.every(x=>!['home','shop','sessions','track','account'].includes(x.key)||x.visible),'Required navigation links must remain visible'),headings:z.partialRecord(z.enum(pageKeys),titleCopy)}).strict();
export type SitePresentation=z.infer<typeof sitePresentationSchema>;
export function defaultNavigation():SitePresentation['navigation']{const labels=[copy('الرئيسية','Home'),copy('المتجر','Shop'),copy('الهدايا','Gifts'),copy('الجلسات','Sessions'),copy('المجلة','Journal'),copy('الأبراج والدليل','Zodiac & guide'),copy('عنّا','About'),copy('تتبع الطلب','Track'),copy('حسابي','My account')];return navigationKeys.map((key,i)=>({key,label:labels[i],visible:true}));}
export function navigationLinks(value:SitePresentation|undefined,locale:'ar'|'en',includeHidden=false){return (value?.navigation??defaultNavigation()).filter(x=>includeHidden||x.visible).map(x=>[x.key==='home'?'':x.key,x.label[locale]]);}
export function pageHeading(value:SitePresentation|undefined,key:PageKey,locale:'ar'|'en',fallback:string){return value?.headings[key]?.[locale]??fallback;}

const giftCardKeys=['occasion','soft','heritage'] as const;
const giftCardSchema=z.object({id:z.enum(giftCardKeys),title:titleCopy,cta:navCopy,customUrl:customCtaUrlSchema.optional(),image:z.string().regex(/^[a-f0-9]{64}$/).nullable(),category:z.string().regex(/^[a-z0-9][a-z0-9-]{0,59}$/).nullable(),visible:z.boolean()}).strict();
export const giftCardsSchema=z.array(giftCardSchema).max(3).refine(items=>new Set(items.map(x=>x.id)).size===items.length);
export type GiftCard=z.infer<typeof giftCardSchema>;
export const giftCardArt={occasion:'editorial-gifts',soft:'feature-rose-collection',heritage:'category-jewelry'} as const;
export function defaultGiftCards():GiftCard[]{return [
 {id:'occasion',title:copy('هدية للمناسبات','Occasion gifts'),cta:copy('استكشاف المجموعة','Explore collection'),image:null,category:'gifts',visible:true},
 {id:'soft',title:copy('ألوان ناعمة وتفاصيل شخصية','Soft colors & personal details'),cta:copy('استكشاف المجموعة','Explore collection'),image:null,category:'bracelets',visible:true},
 {id:'heritage',title:copy('لمسة من التراث المصري','Egyptian-inspired details'),cta:copy('استكشاف المجموعة','Explore collection'),image:null,category:'jewelry',visible:true}
];}

// Only published categories containing at least one published product are customer-facing destinations.
export function availableGiftCategories<T extends {id:string;visible:boolean}>(config:{categories:T[];products:{category:string;visible:boolean}[]}):T[]{const populated=new Set(config.products.filter(p=>p.visible).map(p=>p.category));return config.categories.filter(c=>c.visible&&populated.has(c.id));}
