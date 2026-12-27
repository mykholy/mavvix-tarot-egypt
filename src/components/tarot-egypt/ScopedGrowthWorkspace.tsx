'use client';
import {useEffect,useState} from 'react';
import {GrowthStudio} from './GrowthStudio';
import type {GrowthMetrics} from '@/lib/tarot-egypt/growth-studio-model';
import type {Lang} from '@/lib/tarot-egypt/content';
import type {FeatureFlags} from '@/lib/tarot-egypt/feature-policy';
import {call,btn,errorText,tx} from './LiveShared';
export function ScopedGrowthWorkspace({locale,brand,features,canNavigate,onNavigate}:{locale:Lang;brand:string;features:FeatureFlags;canNavigate:(id:string)=>boolean;onNavigate:(id:string)=>void}){
 const [metrics,setMetrics]=useState<GrowthMetrics|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(true);
 async function load(){setBusy(true);setError('');try{setMetrics((await call<{metrics:GrowthMetrics}>({action:'growthRead'})).metrics)}catch(e){setMetrics(null);setError(errorText(locale,e))}finally{setBusy(false)}}
 useEffect(()=>{void load()},[locale]);
 return <div className="space-y-3">{error&&<p role="alert" className="text-red-800">{error}</p>}{metrics?<GrowthStudio locale={locale} brand={brand} metrics={metrics} dirty={false} features={features} canNavigate={canNavigate} onNavigate={onNavigate}/>:busy?<p role="status">{tx(locale,'جارٍ التحميل','Loading')}</p>:<button className={btn} onClick={()=>void load()}>{tx(locale,'إعادة المحاولة','Retry')}</button>}</div>;
}
