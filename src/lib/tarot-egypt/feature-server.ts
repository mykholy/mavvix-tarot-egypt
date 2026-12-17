import 'server-only';
import {isDeepStrictEqual} from 'node:util';
import {publicConfig,type LiveConfig} from './live-model';
import {defaultLunarZodiac} from './lunar-zodiac';
import {resolveFeatureFlags,type FeatureKey} from './feature-policy';
export const featureFlags=()=>resolveFeatureFlags(process.env);
const configKeys:Partial<Record<FeatureKey,readonly (keyof LiveConfig)[]>>={
 loyalty:['loyalty'],cartRecovery:['cartRecovery'],productBundles:['productSets'],campaigns:['campaigns'],promotions:['promotions'],marketingDisplay:['marketing'],
 products:['products'],categories:['categories'],services:['services'],schedule:['week','exceptions','step','bookingHorizon'],
 brand:['brand','headline','intro','announcement','announcementEnabled','logo','primary','accent','surface','sitePresentation','giftCards','servicePromises','productCardImageFit'],
 slides:['slides','autoplay'],sections:['blocks'],zodiac:['zodiac'],lunarZodiac:['lunarZodiac'],articles:['articles'],faq:['faq'],
 shipping:['shipping','shippingEnabled','shippingZones'],settings:['checkoutCountries','storefrontAssistance','catalogFeed','payment','whatsapp','phone','email','address','social','orderThankYou','bookingThankYou','privacy','terms'],adPixels:['adPixels']
};
// Never persist this projection. Core catalog, identity, payment and historical obligations remain intact when management is disabled.
export function effectivePublicConfig(c:LiveConfig,flags=featureFlags()){
 const effective={...c};
 for(const [feature,key] of Object.entries({loyalty:'loyalty',cartRecovery:'cartRecovery',productBundles:'productSets',campaigns:'campaigns',promotions:'promotions',marketingDisplay:'marketing'}) as [FeatureKey,keyof LiveConfig][]){
  if(!flags[feature])Object.assign(effective,{[key]:undefined});
 }
 if(!flags.slides){effective.slides=[];effective.autoplay=false;}
 if(!flags.sections)effective.blocks=[];
 if(!flags.zodiac)effective.zodiac=[];
 if(!flags.lunarZodiac)effective.lunarZodiac={...(c.lunarZodiac??defaultLunarZodiac()),enabled:false,showHome:false,showDirectory:false};
 if(!flags.articles)effective.articles=[];
 if(!flags.faq)effective.faq=[];
 if(!flags.articles||!flags.faq)effective.blocks=effective.blocks.filter(block=>!(block.id==='journal'&&!flags.articles||block.id==='faq'&&!flags.faq));
 return publicConfig(effective);
}
export function disabledConfigChanged(before:LiveConfig,after:LiveConfig,flags=featureFlags()){
 return (Object.entries(configKeys) as [FeatureKey,readonly (keyof LiveConfig)[]][]).some(([feature,keys])=>!flags[feature]&&keys.some(key=>!isDeepStrictEqual(before[key],after[key])));
}
