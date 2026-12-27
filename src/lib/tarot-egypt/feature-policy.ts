// Safe, serializable feature decisions for server and client. Never read env in a client bundle.
export const featureDefinitions={
 loyalty:{env:'TAROT_FEATURE_LOYALTY',defaultEnabled:false},
 cartRecovery:{env:'TAROT_FEATURE_CART_RECOVERY',defaultEnabled:false},
 productBundles:{env:'TAROT_FEATURE_PRODUCT_BUNDLES',defaultEnabled:false},
 campaigns:{env:'TAROT_FEATURE_CAMPAIGNS',defaultEnabled:false},
 growthStudio:{env:'TAROT_FEATURE_GROWTH_STUDIO',defaultEnabled:false},
 advancedAnalytics:{env:'TAROT_FEATURE_ADVANCED_ANALYTICS',defaultEnabled:false},
 promotions:{env:'TAROT_FEATURE_PROMOTIONS',defaultEnabled:true},
 marketingDisplay:{env:'TAROT_FEATURE_MARKETING_DISPLAY',defaultEnabled:true},
 overview:{env:'TAROT_FEATURE_OVERVIEW',defaultEnabled:true},
 orders:{env:'TAROT_FEATURE_ORDERS',defaultEnabled:true},
 customers:{env:'TAROT_FEATURE_CUSTOMERS',defaultEnabled:true},
 bookings:{env:'TAROT_FEATURE_BOOKINGS',defaultEnabled:true},
 products:{env:'TAROT_FEATURE_PRODUCTS',defaultEnabled:true},
 categories:{env:'TAROT_FEATURE_CATEGORIES',defaultEnabled:true},
 services:{env:'TAROT_FEATURE_SERVICES',defaultEnabled:true},
 schedule:{env:'TAROT_FEATURE_SCHEDULE',defaultEnabled:true},
 brand:{env:'TAROT_FEATURE_BRAND',defaultEnabled:true},
 media:{env:'TAROT_FEATURE_MEDIA',defaultEnabled:true},
 slides:{env:'TAROT_FEATURE_SLIDES',defaultEnabled:true},
 sections:{env:'TAROT_FEATURE_SECTIONS',defaultEnabled:true},
 zodiac:{env:'TAROT_FEATURE_ZODIAC',defaultEnabled:true},
 lunarZodiac:{env:'TAROT_FEATURE_LUNAR_ZODIAC',defaultEnabled:true},
 articles:{env:'TAROT_FEATURE_ARTICLES',defaultEnabled:true},
 faq:{env:'TAROT_FEATURE_FAQ',defaultEnabled:true},
 shipping:{env:'TAROT_FEATURE_SHIPPING',defaultEnabled:true},
 settings:{env:'TAROT_FEATURE_SETTINGS',defaultEnabled:true},
 staff:{env:'TAROT_FEATURE_STAFF',defaultEnabled:true},
 adPixels:{env:'TAROT_FEATURE_AD_PIXELS',defaultEnabled:true},
 reviews:{env:'TAROT_FEATURE_REVIEWS',defaultEnabled:true},
} as const;
export type FeatureKey=keyof typeof featureDefinitions;
export type FeatureFlags=Record<FeatureKey,boolean>;
export const adminFeatureTabs:Partial<Record<string,FeatureKey>>={loyalty:'loyalty',recovery:'cartRecovery',sets:'productBundles',campaigns:'campaigns',growth:'growthStudio',analytics:'advancedAnalytics',promotions:'promotions',marketing:'marketingDisplay',overview:'overview',orders:'orders',customers:'customers',bookings:'bookings',products:'products',categories:'categories',services:'services',schedule:'schedule',brand:'brand',media:'media',slides:'slides',sections:'sections',zodiac:'zodiac',lunarZodiac:'lunarZodiac',articles:'articles',faq:'faq',shipping:'shipping',settings:'settings',staff:'staff',adPixels:'adPixels',reviews:'reviews'};
export function tabEnabled(flags:FeatureFlags,tab:string){const key=adminFeatureTabs[tab];return !key||flags[key];}
export function resolveFeatureFlags(env:Record<string,string|undefined>):FeatureFlags{
 return Object.fromEntries(Object.entries(featureDefinitions).map(([key,def])=>{
  const raw=env[def.env]?.trim().toLowerCase();
  return [key,raw===undefined||raw===''?def.defaultEnabled:raw==='true'||raw==='1'];
 })) as FeatureFlags;
}

/** Operational API surface gates. Recovery/privacy, login and existing public receipts are deliberately not gated. */
export function actionFeature(action:unknown):FeatureKey|undefined{
 if(typeof action!=='string')return;
 if(action==='ownerCustomerList'||action==='staffCustomerList'||action==='customerTag')return 'customers';
 if(/^(ownerOrder|staffOrder|ownerBulk|staffBulk|shipment|refund)/.test(action)||['orderDetails','orderNote','paymentStatus','staffRead'].includes(action))return 'orders';
 if(action==='staffBookingRead')return 'bookings';
 if(action.startsWith('staff'))return 'staff';
 if(action.startsWith('catalogProduct'))return 'products';
 if(action.startsWith('catalogCategory'))return 'categories';
 if(action.startsWith('media'))return 'media';
 if(action.startsWith('review'))return 'reviews';
 if(action==='growthRead')return 'growthStudio';
 if(action==='loyaltyRead'||action==='loyaltySave')return 'loyalty';
 if(action==='campaignRead'||action==='campaignSave')return 'campaigns';
 if(action.startsWith('contentFaq'))return 'faq';
 if(action==='serviceRead'||action==='serviceSave')return 'services';
 if(action==='scheduleRead'||action==='scheduleSave')return 'schedule';
 if(action.startsWith('adPixel'))return 'adPixels';
 if(action.startsWith('contentLunar'))return 'lunarZodiac';
 if(action.startsWith('contentZodiac'))return 'zodiac';
 if(action.startsWith('contentArticle'))return 'articles';
 if(action.startsWith('productSet'))return 'productBundles';
 if(action.startsWith('contentSlide'))return 'slides';
 if(action.startsWith('contentHome'))return 'sections';
 if(action.startsWith('settingsBrand')||action.startsWith('settingsNavigation'))return 'brand';
 if(action.startsWith('settingsShipping'))return 'shipping';
 if(action.startsWith('settingsContact'))return 'settings';
 if(action.startsWith('marketingDisplay'))return 'marketingDisplay';
 if(action.startsWith('marketingPromotion'))return 'promotions';
}
export function statusFeature(reference:unknown):FeatureKey|undefined{return typeof reference==='string'?reference.startsWith('TE-B-')?'bookings':reference.startsWith('TE-O-')?'orders':undefined:undefined;}
export function publicPathEnabled(flags:FeatureFlags,path:string){
 const first=path.replace(/^\//,'').split('/')[0];
 if(first==='journal')return flags.articles;
 if(first==='faq')return flags.faq;
 if(first==='arabic-lunar-zodiac')return flags.lunarZodiac;
 if(first==='campaigns')return flags.campaigns;
 return true;
}

// Pause new business if the management workflow needed to fulfill it is disabled.
export const ordersEnabled=(flags:FeatureFlags)=>flags.orders&&flags.products;
export const bookingsEnabled=(flags:FeatureFlags)=>flags.bookings&&flags.services&&flags.schedule;

