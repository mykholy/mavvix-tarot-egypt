import {bookingFilters} from './booking-filters';
import {customCtaUrlSchema} from './cta-url';
import {countryCodes} from './checkout-countries.mjs';
import type {OrderFunnel} from './order-funnel-model';
import type {PromotionPerformance} from './promotion-performance-model';
import {bulkOrderActions} from './bulk-order-model';
import {ownerOrderActions} from './owner-orders-model';
import {customerDirectorySchema,staffCustomerDirectorySchema} from './customer-directory-model';
import {attributionSchema,type AttributionReport} from './attribution-model';
import {refundActions} from './refund-model';
import {shipmentActions} from './shipment-model';
import {z} from 'zod';
import {articleBodyLimit} from './field-validation';
import {adPixelSettingsSchema} from './ad-pixel-settings';
import {sitePresentationSchema,giftCardsSchema} from './site-presentation';
import {servicePromisesSchema} from './service-promises';
import {richContentSchema} from './rich-content';
import {wysiwygSchema} from './wysiwyg-model';
import {lunarZodiacSchema,defaultLunarZodiac} from './lunar-zodiac';
import {marketingSchema,publicMarketing} from './marketing-model';
import {campaignsSchema} from './campaign-model';
import {shippingZonesSchema} from './shipping-model';
import {loyaltySchema} from './loyalty-model';
import {productSetsSchema,resolveSet} from './product-set-model';
import {couponSchema,promotionSettingsSchema} from './promotion-model';
import {categories,brandProfile,tarotDefaults} from './content';
export const tr=z.object({ar:z.string().trim().min(1).max(180),en:z.string().trim().min(1).max(180)}).strict();
export const longText=z.object({ar:z.string().trim().max(3000),en:z.string().trim().max(3000)}).strict();
const slug=z.string().regex(/^[a-z0-9][a-z0-9-]{0,59}$/);
const imageId=z.string().regex(/^[a-f0-9]{64}$/);
const price=z.number().int().min(0).max(100000000); // integer piastres
const clock=z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>{const d=new Date(s+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s});
const unique=<T>(values:T[])=>new Set(values).size===values.length;
export const windowSchema=z.object({start:clock,end:clock}).strict().refine(v=>v.start<v.end);
const windows=z.array(windowSchema).max(12).refine(v=>v.every((a,i)=>v.every((b,j)=>i===j||a.end<=b.start||b.end<=a.start)));
export const categorySchema=z.object({description:longText.optional(),id:slug,name:tr,image:imageId.nullable(),visible:z.boolean()}).strict();
export const skuSchema=z.string().trim().regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/);
export const variantSchema=z.object({id:slug,sku:skuSchema,options:z.record(slug,slug),price,stock:z.number().int().min(0).max(100000),image:imageId.nullable(),visible:z.boolean()}).strict();
const variantAttributeSchema=z.object({id:slug,name:tr,values:z.array(z.object({id:slug,name:tr}).strict()).min(1).max(20).refine(v=>unique(v.map(x=>x.id)))}).strict();
export const variationsSchema=z.object({attributes:z.array(variantAttributeSchema).min(1).max(6).refine(v=>unique(v.map(x=>x.id))),items:z.array(variantSchema).max(250).refine(v=>unique(v.map(x=>x.id))&&unique(v.map(x=>x.sku.toLowerCase())))}).strict().superRefine((v,ctx)=>{
 const keys=v.attributes.map(a=>a.id);const seen=new Set<string>();
 for(const item of v.items){const valid=Object.keys(item.options).length===keys.length&&v.attributes.every(a=>a.values.some(x=>x.id===item.options[a.id]));if(!valid)ctx.addIssue({code:'custom',message:'Invalid variation options: '+item.id});const key=keys.map(k=>item.options[k]).join('|');if(seen.has(key))ctx.addIssue({code:'custom',message:'Duplicate variation combination'});seen.add(key);}
});
export type LiveVariant=z.infer<typeof variantSchema>;
export type LiveVariations=z.infer<typeof variationsSchema>;
export const productDetailsSchema=z.object({
 gallery:z.array(imageId).max(10).refine(unique),
 video:z.discriminatedUnion('provider',[z.object({provider:z.literal('youtube'),id:z.string().regex(/^[A-Za-z0-9_-]{11}$/)}).strict(),z.object({provider:z.literal('vimeo'),id:z.string().regex(/^[0-9]{6,15}$/)}).strict()]).nullable(),
 highlights:z.array(tr).max(8),
 specifications:z.array(z.object({id:slug,label:tr,value:tr}).strict()).max(20).refine(x=>unique(x.map(v=>v.id))),
 care:longText,
 faq:z.array(z.object({id:slug,question:tr,answer:longText}).strict()).max(15).refine(x=>unique(x.map(v=>v.id))),
 related:z.array(slug).max(8).refine(unique),
 crossSell:z.array(slug).max(6).refine(unique)
}).strict();
export type ProductDetails=z.infer<typeof productDetailsSchema>;
export const emptyProductDetails=():ProductDetails=>({gallery:[],video:null,highlights:[],specifications:[],care:{ar:'',en:''},faq:[],related:[],crossSell:[]});
export const productSchema=z.object({fulfillment:z.enum(['physical','digital','service']).optional(),wysiwygDescription:wysiwygSchema.optional(),richDescription:richContentSchema.optional(),details:productDetailsSchema.optional(),variations:variationsSchema.optional(),sku:skuSchema.optional(),id:slug,category:slug,name:tr,description:longText,price:price.nullable(),stock:z.number().int().min(0).max(100000),image:imageId.nullable(),visible:z.boolean(),featured:z.boolean(),requestOnly:z.boolean().optional(),illustrativeImage:z.boolean().optional()}).strict();
export const serviceSchema=z.object({id:slug,name:tr,description:longText,price:price.nullable(),duration:z.number().int().min(15).max(240),image:imageId.nullable(),visible:z.boolean()}).strict();
export const slideSchema=z.object({id:slug,title:tr,description:longText,cta:tr,customUrl:customCtaUrlSchema.optional(),route:z.enum(['shop','sessions','about','guide']),image:imageId.nullable(),art:z.enum(['hero-01','hero-02','hero-03','hero-04','hero-05']),visible:z.boolean()}).strict();
const social=z.object({label:z.string().trim().min(1).max(30),url:z.url().refine(v=>v.startsWith('https://'))}).strict();
export const blockSchema=z.object({catalog:z.object({category:slug,limit:z.number().int().min(1).max(12)}).strict().optional(),id:slug,title:tr,description:longText,visible:z.boolean(),image:imageId.nullable().optional(),cta:tr.optional(),customUrl:customCtaUrlSchema.optional(),route:z.enum(['shop','sessions','about','guide','track','gifts','journal','contact','faq']).optional()}).strict();
export const zodiacSchema=z.object({id:slug,name:tr,period:tr,description:longText,stone:longText,image:imageId.nullable()}).strict();
export const articleSchema=z.object({wysiwygBody:wysiwygSchema.optional(),richBody:richContentSchema.optional(),id:slug,title:tr,category:z.enum(['stones','style','gifts','ritual','zodiac','sessions']),art:z.enum(['editorial-guide','feature-amethyst-bracelet','editorial-gifts','category-incense','category-oils','category-jewelry','feature-rose-collection','editorial-sessions']),excerpt:longText,body:z.object({ar:z.string().trim().max(articleBodyLimit),en:z.string().trim().max(articleBodyLimit)}).strict(),image:imageId.nullable(),visible:z.boolean()}).strict();
export const faqSchema=z.object({id:slug,question:tr,answer:longText}).strict();
export const paymentMethodSchema=z.enum(['confirm','whatsapp','instapay','vodafoneCash']);
export type PaymentMethod=z.infer<typeof paymentMethodSchema>;
export const paymentSettingsSchema=z.object({confirmEnabled:z.boolean().optional(),whatsapp:z.boolean(),instapay:z.boolean(),instapayAddress:z.string().trim().max(100).regex(/^(?:[a-zA-Z0-9._-]+@instapay|01[0125]\d{8})?$/i),vodafoneCash:z.boolean().optional(),vodafoneCashNumber:z.string().trim().regex(/^(?:01[0125]\d{8})?$/).optional(),proofEnabled:z.boolean().optional()}).strict();
export const catalogFeedSchema=z.object({enabled:z.boolean(),entries:z.array(z.object({productId:slug,brand:z.string().trim().min(1).max(100),condition:z.enum(['new','used','refurbished']),gtin:z.string().regex(/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/).optional(),mpn:z.string().trim().min(1).max(70).optional()}).strict()).max(1000).refine(v=>unique(v.map(x=>x.productId)))}).strict();
export type CatalogFeed=z.infer<typeof catalogFeedSchema>;
export const configSchema=z.object({productCardImageFit:z.enum(['contain','cover']).optional(),checkoutCountries:z.array(z.string().refine(code=>countryCodes.includes(code),'Unknown country')).min(1).max(250).refine(c=>new Set(c).size===c.length).optional(),lunarZodiac:lunarZodiacSchema.optional(),servicePromises:servicePromisesSchema.optional(),announcementEnabled:z.boolean().optional(),giftCards:giftCardsSchema.optional(),sitePresentation:sitePresentationSchema.optional(),storefrontAssistance:z.object({floatingWhatsApp:z.boolean(),concierge:z.boolean(),aiRanking:z.boolean(),contactHeading:tr,conciergeHeading:tr,conciergeGreeting:tr}).strict().optional(),adPixels:adPixelSettingsSchema.optional(),loyalty:loyaltySchema.optional(),productSets:productSetsSchema.optional(),shippingZones:shippingZonesSchema.optional(),cartRecovery:z.object({enabled:z.boolean(),allowContact:z.boolean()}).strict().optional(),campaigns:campaignsSchema.optional(),marketing:marketingSchema.optional(),promotions:promotionSettingsSchema.optional(),catalogFeed:catalogFeedSchema.optional(),payment:paymentSettingsSchema.optional(),brand:tr,headline:tr,intro:longText,announcement:tr,logo:imageId.nullable(),primary:z.string().regex(/^#[a-f0-9]{6}$/i),accent:z.string().regex(/^#[a-f0-9]{6}$/i),surface:z.string().regex(/^#[a-f0-9]{6}$/i),whatsapp:z.string().regex(/^\d{8,15}$/).or(z.literal('')),phone:z.string().max(30),email:z.email().or(z.literal('')),address:longText,social:z.array(social).max(10),shipping:price,shippingEnabled:z.boolean(),slides:z.array(slideSchema).max(12).refine(v=>unique(v.map(x=>x.id))),autoplay:z.boolean(),categories:z.array(categorySchema).max(100).refine(v=>unique(v.map(x=>x.id))),products:z.array(productSchema).max(1000).refine(v=>unique(v.map(x=>x.id))),services:z.array(serviceSchema).max(100).refine(v=>unique(v.map(x=>x.id))),week:z.array(windows).length(7),exceptions:z.array(z.object({date,windows}).strict()).max(365).refine(v=>unique(v.map(x=>x.date))),step:z.number().int().min(15).max(120),bookingHorizon:z.number().int().min(1).max(180),zodiac:z.array(zodiacSchema).max(12).refine(v=>unique(v.map(x=>x.id))).optional(),blocks:z.array(blockSchema).max(24).refine(v=>unique(v.map(x=>x.id))),articles:z.array(articleSchema).max(100).refine(v=>unique(v.map(x=>x.id))).optional(),faq:z.array(faqSchema).max(50).refine(v=>unique(v.map(x=>x.id))),orderThankYou:longText,bookingThankYou:longText,privacy:longText,terms:longText}).strict().superRefine((c,ctx)=>{
 if(c.payment?.confirmEnabled===false&&!c.payment.whatsapp&&!c.payment.instapay&&!c.payment.vodafoneCash)ctx.addIssue({code:'custom',path:['payment','confirmEnabled'],message:'Enable at least one payment method'});
 if(c.payment?.whatsapp&&!c.whatsapp)ctx.addIssue({code:'custom',message:'WhatsApp payment requires a contact number'});
 if(c.payment?.instapay&&!c.payment.instapayAddress)ctx.addIssue({code:'custom',path:['payment','instapayAddress'],message:'InstaPay requires a payment address'});
 if(c.payment?.vodafoneCash&&!c.payment.vodafoneCashNumber)ctx.addIssue({code:'custom',path:['payment','vodafoneCashNumber'],message:'Vodafone Cash requires a recipient number'});
 const allSkus=c.products.flatMap(p=>[...(p.sku?[p.sku.toLowerCase()]:[]),...(p.variations?.items??[]).map(v=>v.sku.toLowerCase())]);if(!unique(allSkus))ctx.addIssue({code:'custom',path:['products'],message:'Duplicate product or variation SKU'});
 for(const [i,p] of c.products.entries()){if(p.details&&[...p.details.related,...p.details.crossSell].some(id=>id===p.id))ctx.addIssue({code:'custom',message:'Self-referencing recommendation: '+p.id});if(!c.categories.some(x=>x.id===p.category)){ctx.addIssue({code:'custom',path:['products',i,'category'],message:'Unknown product category: '+p.id});}if(p.visible){if(p.variations?!p.variations.items.some(v=>v.visible):p.price===null)ctx.addIssue({code:'custom',path:['products',i,'price'],message:'Published product requires price'});if(!p.image)ctx.addIssue({code:'custom',path:['products',i,'image'],message:'Published product requires image'});for(const l of ['ar','en'] as const)if(!p.description[l])ctx.addIssue({code:'custom',path:['products',i,'description',l],message:'Published product requires description'});if(!c.categories.some(x=>x.id===p.category&&x.visible))ctx.addIssue({code:'custom',path:['products',i,'category'],message:'Published product requires active category'});}}
 for(const [i,a] of (c.articles??[]).entries())if(a.visible)for(const field of ['excerpt','body'] as const)for(const lang of ['ar','en'] as const)if(!a[field][lang])ctx.addIssue({code:'too_small',origin:'string',minimum:1,inclusive:true,path:['articles',i,field,lang],message:'Published article requires bilingual content'});
 for(const [i,s] of c.services.entries())if(s.visible){if(s.price===null)ctx.addIssue({code:'custom',path:['services',i,'price'],message:'Published service requires price'});for(const l of ['ar','en'] as const)if(!s.description[l])ctx.addIssue({code:'custom',path:['services',i,'description',l],message:'Published service requires description'});}
});
export type LiveConfig=z.infer<typeof configSchema>;
export type LiveProduct=z.infer<typeof productSchema>;
export function variantLabel(p:LiveProduct,v:LiveVariant,locale:'ar'|'en'){return (p.variations?.attributes??[]).map(a=>a.name[locale]+': '+(a.values.find(x=>x.id===v.options[a.id])?.name[locale]??'')).join(' / ');}
export function productStock(p:LiveProduct){return p.variations?p.variations.items.filter(v=>v.visible).reduce((n,v)=>n+v.stock,0):p.stock;}
export type LiveService=z.infer<typeof serviceSchema>;
export type LiveSlide=z.infer<typeof slideSchema>;
const t=(ar:string,en:string)=>({ar,en});
export const initialZodiac=[
 ['capricorn','الجدي','Capricorn','22 ديسمبر – 19 يناير','Dec 22 – Jan 19'],
 ['aquarius','الدلو','Aquarius','20 يناير – 18 فبراير','Jan 20 – Feb 18'],
 ['pisces','الحوت','Pisces','19 فبراير – 20 مارس','Feb 19 – Mar 20'],
 ['aries','الحمل','Aries','21 مارس – 19 أبريل','Mar 21 – Apr 19'],
 ['taurus','الثور','Taurus','20 أبريل – 20 مايو','Apr 20 – May 20'],
 ['gemini','الجوزاء','Gemini','21 مايو – 20 يونيو','May 21 – Jun 20'],
 ['cancer','السرطان','Cancer','21 يونيو – 22 يوليو','Jun 21 – Jul 22'],
 ['leo','الأسد','Leo','23 يوليو – 22 أغسطس','Jul 23 – Aug 22'],
 ['virgo','العذراء','Virgo','23 أغسطس – 22 سبتمبر','Aug 23 – Sep 22'],
 ['libra','الميزان','Libra','23 سبتمبر – 22 أكتوبر','Sep 23 – Oct 22'],
 ['scorpio','العقرب','Scorpio','23 أكتوبر – 21 نوفمبر','Oct 23 – Nov 21'],
 ['sagittarius','القوس','Sagittarius','22 نوفمبر – 21 ديسمبر','Nov 22 – Dec 21']
].map(([id,ar,en,periodAr,periodEn])=>({id,name:t(ar,en),period:t(periodAr,periodEn),description:t('',''),stone:t('',''),image:null}));
export const initialConfig:LiveConfig={zodiac:initialZodiac,
 brand:tarotDefaults.brand,headline:tarotDefaults.headline,intro:tarotDefaults.intro,announcement:t('تاروت إيجيبت | استكشاف عالمنا','Tarot Egypt | Discover our world'),logo:null,primary:'#160F24',accent:'#C5A36A',surface:'#F7F2E9',whatsapp:'201080827117',phone:'01080827117',email:'',address:t('',''),social:brandProfile.social,shipping:0,shippingEnabled:false,
 slides:[
 {id:'stones',title:t('عالم من الجمال والتفاصيل الفريدة','A world of extraordinary details'),description:t('الأحجار والإكسسوارات والرموز المصرية.','Gemstones, accessories and Egyptian symbolism.'),cta:t('استكشاف المتجر','Explore the boutique'),route:'shop',image:null,art:'hero-01',visible:true},
 {id:'jewelry',title:t('تفاصيل تعبّر عن ذوقك','Details that express your style'),description:t('قطع متنوعة تناسب ذوقك.','Find a piece that feels like you.'),cta:t('تصفح المتجر','Shop collections'),route:'shop',image:null,art:'hero-02',visible:true},
 {id:'incense',title:t('لحظات من الهدوء والجمال','Moments of beauty and calm'),description:t('البخور والعطور والتفاصيل الدافئة.','Incense, fragrance and warm details.'),cta:t('استكشاف عالمنا','Discover our world'),route:'about',image:null,art:'hero-03',visible:true},
 {id:'sessions',title:t('مساحة للتأمل واكتشاف الرموز','A moment for reflection'),description:t('تجارب شخصية رمزية.','Personal symbolic experiences.'),cta:t('استكشاف الجلسات','Explore sessions'),route:'sessions',image:null,art:'hero-04',visible:true},
 {id:'gifts',title:t('هدايا تحمل لمسة شخصية','Gifts with a personal touch'),description:t('اختيارات مستوحاة من الألوان والتفاصيل.','Considered choices inspired by colors and details.'),cta:t('تصفح المتجر','Explore the boutique'),route:'shop',image:null,art:'hero-05',visible:true}
 ],autoplay:true,categories:categories.map(([id,ar,en])=>({id,name:t(ar,en),image:null,visible:true})),products:[],services:tarotDefaults.catalog.slice(0,3).map((s,i)=>({id:['tarot','pendulum','runes'][i],name:s.title,description:s.description,price:null,duration:60,image:null,visible:false})),week:Array.from({length:7},()=>[]),exceptions:[],step:30,bookingHorizon:60,
 blocks:[
 {id:'collections',title:t('لكل قطعة حكاية','Every piece has a story'),description:t('مجموعات متنوعة تناسب مختلف الأذواق.','Explore our collections.'),visible:true},
 {id:'featured',title:t('مختارات مميزة','The curated edit'),description:t('تفاصيل مختارة بعناية.','Thoughtfully selected details.'),visible:true},
 {id:'story',title:t('عالم تاروت إيجيبت','The Tarot Egypt world'),description:brandProfile.story,visible:true},
 {id:'gifts',title:t('هدايا بتفاصيل لا تنسى','Gifts with memorable details'),description:t('هدايا تناسب أذواق الأحباء.','Choose a gift to suit someone you love.'),visible:true},
 {id:'services',title:t('لحظات للتأمل الشخصي','Personal reflection experiences'),description:t('تجارب رمزية وليست بديلاً عن الاستشارة الطبية أو المهنية.','Symbolic experiences, not a substitute for medical or professional advice.'),visible:true},
 {id:'tools',title:t('استكشاف عالم الأبراج والأحجار','Explore zodiac signs and gemstones'),description:t('أدوات ثقافية وترفيهية للاختيار والتأمل.','Cultural and entertainment tools for exploration.'),visible:true},
 {id:'guide',title:t('دليل الأحجار والإكسسوارات','The gemstone & jewelry guide'),description:t('يُرجى حفظ القطع بعيداً عن الاحتكاك والتحقق من ملاءمة الماء لكل حجر.','Store pieces separately and check water compatibility for each stone.'),visible:true},
 {id:'social',title:t('متابعة عالمنا','Follow our world'),description:t('التواصل معنا عبر حساباتنا.','Stay connected through our social channels.'),visible:true},
 {id:'faq',title:t('أسئلة شائعة','Frequently asked questions'),description:t('',''),visible:true},
 {id:'tracking',title:t('متابعة طلبك','Track your request'),description:t('يُرجى استخدام رقم التتبع ورقم الهاتف المسجل.','Use your tracking number and registered phone.'),visible:true}
 ],faq:[{id:'order',question:t('ماذا يحدث بعد تسجيل الطلب؟','What happens after ordering?'),answer:t('يتواصل فريق المتجر لتأكيد الطلب وتفاصيل التوصيل والدفع قبل التنفيذ.','The team reviews the order and confirms delivery and payment details before fulfilment.')},{id:'appointment',question:t('هل تسجيل الموعد يعني تأكيد الحجز؟','Is a requested appointment confirmed?'),answer:t('لا، يصلك رقم للمتابعة ويظل الموعد قيد المراجعة حتى تأكيد الفريق.','No. You receive a tracking number and the appointment remains under review until confirmed.')}],
 orderThankYou:t('شكراً لطلبك. استلمنا طلبك وسيقوم فريق تاروت إيجيبت بمراجعته والتواصل معك على رقم الهاتف لتأكيد الطلب والتوصيل. يُرجى الاحتفاظ برقم التتبع.','Thank you. We received your order. Tarot Egypt will review it and contact you to confirm delivery. Keep your tracking number.'),bookingThankYou:t('شكراً لحجزك. استلمنا طلب الموعد وسيقوم الفريق بمراجعته والتواصل معك لتأكيد الجلسة. يُرجى الاحتفاظ برقم التتبع.','Thank you. We received your appointment request. Our team will contact you to confirm the session. Keep your tracking number.'),
 privacy:t('نستخدم بيانات التواصل والعنوان لإدارة طلبك أو حجزك. يمكنك التواصل معنا للاستفسار عن بياناتك.','We use contact and address information to manage your order or appointment. Contact us with questions about your data.'),terms:t('يخضع الطلب والموعد لتأكيد فريق المتجر. لا يتم تحصيل مدفوعات إلكترونية من الموقع حالياً.','Orders and appointments are subject to confirmation by our team. The website does not collect online payments currently.')
};
export const normalizePhone=(s:string)=>s.replace(/[٠-٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))).replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/[+\s()-]/g,'').replace(/^0020/,'20').replace(/^01(\d{9})$/,'201$1');
const phone=z.string().max(32).transform(normalizePhone).pipe(z.string().regex(/^\d{8,15}$/));
const contact=z.object({name:z.string().trim().min(2).max(120),phone,email:z.email().max(160).or(z.literal('')),notes:z.string().trim().max(1500),consent:z.literal(true)}).strict();
const address=z.object({country:z.string().trim().min(2).max(80),governorate:z.string().trim().min(2).max(100),city:z.string().trim().min(2).max(100),street:z.string().trim().min(3).max(180),building:z.string().trim().max(60),floor:z.string().trim().max(40),apartment:z.string().trim().max(40),landmark:z.string().trim().max(200)}).strict();
export const cartItems=z.array(z.object({id:slug,variantId:slug.optional(),quantity:z.number().int().min(1).max(50)}).strict()).min(1).max(50).refine(v=>unique(v.map(x=>x.id+':'+(x.variantId??''))));
export const publicActionSchema=z.discriminatedUnion('action',[
 z.object({action:z.literal('quote'),redeemPoints:z.number().int().min(1).max(1000000).optional(),items:cartItems,governorate:z.string().max(60).optional(),coupon:couponSchema.optional()}).strict(),
 z.object({action:z.literal('checkout'),attribution:attributionSchema.optional(),redeemPoints:z.number().int().min(1).max(1000000).optional(),id:z.uuid(),saveToAccount:z.literal(true).optional(),recoveryToken:z.string().regex(/^[a-f0-9]{64}$/).optional(),customer:contact,address:address.optional(),paymentMethod:paymentMethodSchema.optional(),coupon:couponSchema.optional(),expected:z.object({subtotal:z.number().int().nonnegative().max(250000000000),discount:z.number().int().nonnegative().max(250000000000),shipping:z.number().int().nonnegative().nullable()}).strict().optional(),items:cartItems}).strict(),
 z.object({action:z.literal('book'),attribution:attributionSchema.optional(),id:z.uuid(),saveToAccount:z.literal(true).optional(),service:slug,date,slot:clock,customer:contact}).strict(),
 z.object({action:z.literal('track'),reference:z.string().trim().toUpperCase().regex(/^TE-[OB]-[A-F0-9]{16}$/),phone}).strict(),
 z.object({action:z.literal('availability'),service:slug,date}).strict()
]);
export type PublicAction=z.infer<typeof publicActionSchema>;
export const adminActionSchema=z.discriminatedUnion('action',[
 ...ownerOrderActions,
 ...bulkOrderActions,
 customerDirectorySchema,staffCustomerDirectorySchema,
 ...shipmentActions,
 ...refundActions,
 z.object({action:z.literal('save'),revision:z.number().int().nonnegative(),config:configSchema}).strict(),
 z.object({action:z.literal('status'),reference:z.string().regex(/^TE-[OB]-[A-F0-9]{16}$/),status:z.enum(['pending','confirmed','processing','shipped','completed','cancelled'])}).strict(),
 z.object({action:z.literal('paymentStatus'),reference:z.string().regex(/^TE-O-[A-F0-9]{16}$/),status:z.enum(['pending','verified'])}).strict(),
 z.object({action:z.literal('orderDetails'),reference:z.string().regex(/^TE-O-[A-F0-9]{16}$/)}).strict(),
 z.object({action:z.literal('orderNote'),reference:z.string().regex(/^TE-O-[A-F0-9]{16}$/),note:z.string().trim().min(1).max(2000)}).strict(),
 z.object({action:z.literal('customerTag'),reference:z.string().regex(/^TE-O-[A-F0-9]{16}$/),tag:z.enum(['standard','vip','followup'])}).strict(),
 z.object({action:z.literal('analytics'),days:z.union([z.literal(7),z.literal(30),z.literal(90)])}).strict(),
 z.object({action:z.literal('read'),page:z.number().int().min(1).max(100000).optional(),query:z.string().trim().max(120).optional(),kind:z.enum(['order','booking']).optional(),...bookingFilters}).strict()
]);
export type AdminAction=z.infer<typeof adminActionSchema>;
export type OrderStatus='pending'|'confirmed'|'processing'|'shipped'|'completed'|'cancelled';
export type LiveRecord={reference:string;kind:'order'|'booking';createdAt:string;updatedAt:string;status:OrderStatus;payload:Record<string,unknown>};
export function publicConfig(c:LiveConfig):LiveConfig{return {...c,lunarZodiac:c.lunarZodiac?.enabled===false?{...defaultLunarZodiac(),enabled:false}:c.lunarZodiac,announcementEnabled:c.announcementEnabled!==false&&!c.marketing?.banner,giftCards:c.giftCards?.filter(x=>x.visible),adPixels:undefined,productSets:c.productSets?.filter(s=>s.active&&resolveSet(s,c.products).length===s.products.length),shippingZones:c.shippingZones?{enabled:c.shippingZones.enabled,zones:c.shippingZones.zones.filter(z=>z.active)}:undefined,campaigns:c.campaigns?.filter(x=>x.published).map(x=>({...x,products:x.products.filter(id=>c.products.some(p=>p.id===id&&p.visible))})),marketing:publicMarketing(c.marketing),promotions:c.promotions?{enabled:c.promotions.enabled,rules:[]}:undefined,products:c.products.filter(p=>p.visible).map(p=>{if(!p.variations)return p;const items=p.variations.items.filter(v=>v.visible);return {...p,price:items.length?Math.min(...items.map(v=>v.price)):null,stock:productStock(p),variations:{...p.variations,items}};}),services:c.services.filter(s=>s.visible),categories:c.categories.filter(s=>s.visible),slides:c.slides.filter(s=>s.visible),blocks:c.blocks.filter(s=>s.visible),articles:(c.articles??[]).filter(a=>a.visible),week:c.week,exceptions:c.exceptions};}
export function minutes(s:string){const [h,m]=s.split(':').map(Number);return h*60+m;}
export function cairoNow(now=new Date()){const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now);const get=(key:string)=>p.find(x=>x.type===key)?.value??'';return {date:get('year')+'-'+get('month')+'-'+get('day'),time:get('hour')+':'+get('minute')};}
export function allowedSlots(config:LiveConfig,service:LiveService,date:string,reserved:{start:number;end:number}[],now=new Date()){
 const today=cairoNow(now);const d=new Date(date+'T00:00:00Z');const delta=(+d-+new Date(today.date+'T00:00:00Z'))/86400000;
 if(!Number.isFinite(delta)||delta<0||delta>config.bookingHorizon||!service.visible)return [];
 const windows=config.exceptions.find(x=>x.date===date)?.windows??config.week[d.getUTCDay()]??[];
 const result:string[]=[];
 for(const w of windows)for(let i=minutes(w.start);i+service.duration<=minutes(w.end);i+=config.step){if(date===today.date&&i<=minutes(today.time))continue;if(reserved.some(r=>i<r.end&&i+service.duration>r.start))continue;result.push(String(Math.floor(i/60)).padStart(2,'0')+':'+String(i%60).padStart(2,'0'));}
 return result.sort();
}
export const imagePath=(id:string)=>'/api/tarot-egypt/media/'+id;

export type AnalyticsDays=7|30|90;
export type LiveAnalytics={funnel:OrderFunnel;promotions:PromotionPerformance;attribution:AttributionReport;days:AnalyticsDays;from:string;to:string;asOf:string;orders:number;bookings:number;pending:number;confirmed:number;completed:number;cancelled:number;orderValue:number;bookingValue:number;completedValue:number;unknownShipping:number;daily:{date:string;orders:number;bookings:number;value:number}[];statuses:{kind:'order'|'booking';status:OrderStatus;count:number}[];topProducts:{id:string;name:{ar:string;en:string};quantity:number;value:number}[];inventory:{published:number;hidden:number;requestOnly:number;inStock:number;lowStock:number;outOfStock:number};recent:{reference:string;kind:'order'|'booking';status:OrderStatus;createdAt:string}[]};
