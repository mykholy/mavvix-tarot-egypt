import 'server-only';
import {isDeepStrictEqual} from 'node:util';
import {publicConfig,type LiveConfig} from './live-model';
import {resolveFeatureFlags,type FeatureFlags} from './feature-policy';
export const featureFlags=()=>resolveFeatureFlags(process.env);
const configKeys={loyalty:'loyalty',cartRecovery:'cartRecovery',productBundles:'productSets',campaigns:'campaigns',promotions:'promotions',marketingDisplay:'marketing'} as const;
// Never persist this projection; saved data and existing financial records stay intact.
export function effectivePublicConfig(c:LiveConfig,flags=featureFlags()){
 const effective={...c};
 for(const [feature,key] of Object.entries(configKeys) as [keyof typeof configKeys,typeof configKeys[keyof typeof configKeys]][]){
  if(!flags[feature])Object.assign(effective,{[key]:undefined});
 }
 return publicConfig(effective);
}
export function disabledConfigChanged(before:LiveConfig,after:LiveConfig,flags=featureFlags()){
 return (Object.entries(configKeys) as [keyof typeof configKeys,typeof configKeys[keyof typeof configKeys]][]).some(([feature,key])=>!flags[feature]&&!isDeepStrictEqual(before[key],after[key]));
}
