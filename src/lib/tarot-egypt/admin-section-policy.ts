import type {FeatureFlags} from './feature-policy';
import {actorCanCapability,actorCanReadOrders,actorCanReadCustomerDirectory,type AdminActor} from './staff-model';

// The order here is also the default allowed landing page order. Never derive
// authority from the URL or the visibility of a client-side navigation item.
export const staffSections=['overview','analytics','growth','loyalty','campaigns','orders','customers','bookings','services','schedule','products','categories','sets','reviews','recovery','media','faq','marketing','promotions','zodiac','lunarZodiac','articles','adPixels','slides','homepage','brand','shipping','settings','staff'] as const;
export type StaffSection=typeof staffSections[number];
export type StaffSectionAccess=Record<StaffSection,boolean>;

export function staffSectionAccess(actor:AdminActor,features:FeatureFlags):StaffSectionAccess{
 const has=(capability:string)=>actorCanCapability(actor,capability);
 return {
  growth:features.growthStudio&&has('growthRead'),
  loyalty:features.loyalty&&has('loyaltyRead'),
  campaigns:features.campaigns&&has('campaignRead'),
  overview:features.overview&&has('analyticsOverviewRead'),
  analytics:features.advancedAnalytics&&has('analyticsAdvancedRead'),
  orders:features.orders&&actorCanReadOrders(actor),
  customers:features.customers&&features.orders&&actorCanReadCustomerDirectory(actor),
  bookings:features.bookings&&has('bookingRead'),
  services:features.services&&has('serviceRead'),
  schedule:features.schedule&&has('scheduleRead'),
  products:features.products&&has('catalogProductRead'),
  categories:features.categories&&has('catalogCategoryRead'),
  sets:features.productBundles&&has('productSetRead'),
  reviews:features.reviews&&has('reviewsModerateList'),
  recovery:features.cartRecovery&&has('cartRecoveryList'),
  media:features.media&&has('mediaRead'),
  faq:features.faq&&has('contentFaqRead'),
  marketing:features.marketingDisplay&&has('marketingDisplayRead'),
  promotions:features.promotions&&has('marketingPromotionRead'),
  zodiac:features.zodiac&&has('contentZodiacRead'),
  adPixels:features.adPixels&&has('adPixelRead'),
  lunarZodiac:features.lunarZodiac&&has('contentLunarRead'),
  articles:features.articles&&has('contentArticleRead'),
  slides:features.slides&&has('contentSlideRead'),
  homepage:features.sections&&has('contentHomeRead'),
  brand:features.brand&&(has('settingsNavigationRead')||has('settingsBrandRead')),
  shipping:features.shipping&&has('settingsShippingRead'),
  staff:features.staff&&has('staffDirectoryRead'),
  settings:features.settings&&has('settingsContactRead'),
 };
}

export function resolveStaffSection(value:string|null|undefined,access:StaffSectionAccess):StaffSection|undefined{
 const id=value==='sections'?'homepage':value;
 if(id==='settings'&&!access.settings){if(access.shipping)return 'shipping';if(access.brand)return 'brand';}
 const requested=staffSections.find(section=>section===id);
 return requested&&access[requested]?requested:staffSections.find(section=>access[section]);
}

