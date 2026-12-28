import {customCapabilities,capabilityDependencies,type CustomCapability} from './custom-role-model';
import type {FeatureFlags,FeatureKey} from './feature-policy';

// Keep unavailable modules out of client-facing role editors without modifying saved roles.
const prefixes:readonly [string,FeatureKey][]=[
 ['analyticsAdvanced','advancedAnalytics'],['analyticsOverview','overview'],['growth','growthStudio'],['loyalty','loyalty'],['campaign','campaigns'],['productSet','productBundles'],['cartRecovery','cartRecovery'],
 ['adPixel','adPixels'],['staff','staff'],['catalogProduct','products'],['catalogCategory','categories'],['service','services'],['schedule','schedule'],['booking','bookings'],['media','media'],['contentFaq','faq'],['contentSlide','slides'],['contentHome','sections'],['contentArticle','articles'],['contentZodiac','zodiac'],['contentLunar','lunarZodiac'],['marketingDisplay','marketingDisplay'],['marketingPromotion','promotions'],['settingsBrand','brand'],['settingsNavigation','brand'],['settingsShipping','shipping'],['settingsContact','settings'],['review','reviews'],['customerDirectory','customers'],['customerTag','customers'],['order','orders'],['customer','orders'],['finance','orders'],['payment','orders'],['shipment','orders'],['refund','orders'],['status','orders']
];
export function availableRoleCapabilities(features:FeatureFlags):CustomCapability[]{
 let next=customCapabilities.filter(p=>{const key=prefixes.find(([prefix])=>p.startsWith(prefix))?.[1];return (!key||features[key])&&(!p.startsWith('customerDirectory')||features.orders)});
 // Hide permissions that cannot be granted without an unavailable prerequisite.
 while(true){const filtered=next.filter(p=>(capabilityDependencies[p]??[]).every(dep=>next.includes(dep)));if(filtered.length===next.length)return next;next=filtered}
}

// Explicit denylist: delegated daily work must not include destructive or security/financial control actions.
const protectedActions=new Set<CustomCapability>([
 'catalogProductDelete','catalogCategoryDelete','serviceDelete','contentFaqDelete','contentArticleDelete','contentHomeDelete','contentSlideDelete','productSetDelete','productSetItemRemove','campaignDelete','campaignSectionRemove','cartRecoveryRemove','cartRecoveryPurge','scheduleWeekRemove','scheduleExceptionRemove','mediaFolderRemove','mediaArchive','marketingDisplayBannerRemove','marketingDisplayPopupRemove',
 'status','paymentStatus','orderCancel','bookingCancel','paymentReverse','refundRecord','catalogProductCsvApply','catalogProductVariantStructure','catalogProductSkuEdit','catalogProductVariantSku','marketingPromotionEngine',
 'staffAccountCreate','staffAccountNameEdit','staffAccountActive','staffAccountPassword','staffAccountAssign','staffAuditRead','staffDirectoryRead',
 'adPixelMetaId','adPixelMetaApproval','adPixelMetaEnable','adPixelTiktokId','adPixelTiktokApproval','adPixelTiktokEnable','adPixelSnapId','adPixelSnapApproval','adPixelSnapEnable','adPixelPublish'
]);
export function siteOperationsCapabilities(features:FeatureFlags):CustomCapability[]{
 let next=availableRoleCapabilities(features).filter(p=>!protectedActions.has(p));
 while(true){const filtered=next.filter(p=>(capabilityDependencies[p]??[]).every(dep=>next.includes(dep)));if(filtered.length===next.length)return next;next=filtered}
}
