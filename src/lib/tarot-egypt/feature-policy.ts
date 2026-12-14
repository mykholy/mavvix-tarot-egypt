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
} as const;
export type FeatureKey=keyof typeof featureDefinitions;
export type FeatureFlags=Record<FeatureKey,boolean>;
export const adminFeatureTabs:Partial<Record<string,FeatureKey>>={loyalty:'loyalty',recovery:'cartRecovery',sets:'productBundles',campaigns:'campaigns',growth:'growthStudio',analytics:'advancedAnalytics',promotions:'promotions',marketing:'marketingDisplay'};
export function tabEnabled(flags:FeatureFlags,tab:string){const key=adminFeatureTabs[tab];return !key||flags[key];}
export function resolveFeatureFlags(env:Record<string,string|undefined>):FeatureFlags{
 return Object.fromEntries(Object.entries(featureDefinitions).map(([key,def])=>{
  const raw=env[def.env]?.trim().toLowerCase();
  return [key,raw===undefined||raw===''?def.defaultEnabled:raw==='true'||raw==='1'];
 })) as FeatureFlags;
}
