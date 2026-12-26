import type {FeatureFlags} from './feature-policy';
import {actorCanCapability,actorCanReadOrders,type AdminActor} from './staff-model';

// The order here is also the default allowed landing page order. Never derive
// authority from the URL or the visibility of a client-side navigation item.
export const staffSections=['orders','bookings','products','categories','reviews','recovery','media','faq','promotions','zodiac','articles','homepage','settings'] as const;
export type StaffSection=typeof staffSections[number];
export type StaffSectionAccess=Record<StaffSection,boolean>;

export function staffSectionAccess(actor:AdminActor,features:FeatureFlags):StaffSectionAccess{
 const has=(capability:string)=>actorCanCapability(actor,capability);
 return {
  orders:features.orders&&actorCanReadOrders(actor),
  bookings:features.bookings&&has('bookingRead'),
  products:features.products&&has('catalogProductRead'),
  categories:features.categories&&has('catalogCategoryRead'),
  reviews:features.reviews&&has('reviewsModerateList'),
  recovery:features.cartRecovery&&has('cartRecoveryList'),
  media:features.media&&has('mediaRead'),
  faq:features.faq&&has('contentFaqRead'),
  promotions:features.promotions&&has('marketingPromotionRead'),
  zodiac:features.zodiac&&has('contentZodiacRead'),
  articles:features.articles&&has('contentArticleRead'),
  homepage:features.sections&&has('contentHomeRead'),
  settings:(features.brand&&(has('settingsNavigationRead')||has('settingsBrandRead')))||(features.settings&&has('settingsContactRead'))||(features.shipping&&has('settingsShippingRead')),
 };
}

export function resolveStaffSection(value:string|null|undefined,access:StaffSectionAccess):StaffSection|undefined{
 const id=value==='sections'?'homepage':value;
 const requested=staffSections.find(section=>section===id);
 return requested&&access[requested]?requested:staffSections.find(section=>access[section]);
}
