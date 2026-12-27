import type {LiveConfig} from './live-model';
import {isScheduled} from './marketing-model';
export const growthTargets=['marketing','promotions','campaigns','categories','sets','sections','recovery','analytics'] as const;
export type GrowthTarget=typeof growthTargets[number];
export type GrowthMetrics=Partial<Record<GrowthTarget,string|boolean>>;
// Only aggregates are returned; the underlying catalogue/configuration is never exposed.
export function growthStudioMetrics(config:LiveConfig,allowed:(id:GrowthTarget)=>boolean=()=>true,now=Date.now()):GrowthMetrics{
 const metrics:GrowthMetrics={};
 if(allowed('marketing'))metrics.marketing=[config.marketing?.banner,config.marketing?.popup].filter(p=>p?.enabled&&isScheduled(p.schedule,now)).length+' / 2';
 if(allowed('promotions')){const rules=config.promotions?.rules??[];metrics.promotions=rules.filter(p=>config.promotions?.enabled&&p.active&&(!p.startsAt||Date.parse(p.startsAt)<=now)&&(!p.endsAt||Date.parse(p.endsAt)>now)).length+' / '+rules.length;}
 if(allowed('campaigns'))metrics.campaigns=(config.campaigns??[]).filter(c=>c.published).length+' / '+(config.campaigns?.length??0);
 if(allowed('categories'))metrics.categories=String(config.categories.filter(c=>c.visible).length);
 if(allowed('sets'))metrics.sets=String((config.productSets??[]).filter(s=>s.active).length);
 if(allowed('sections'))metrics.sections=String(config.blocks.filter(s=>s.visible).length);
 if(allowed('recovery'))metrics.recovery=!!config.cartRecovery?.enabled;
 if(allowed('analytics'))metrics.analytics='UTM';
 return metrics;
}
