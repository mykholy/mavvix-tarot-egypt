'use client';
import {useEffect,useRef,useState} from 'react';
import type {Campaign} from '@/lib/tarot-egypt/campaign-model';
import type {CampaignPreviewConfig} from '@/lib/tarot-egypt/scoped-campaign-model';
import type {Lang} from '@/lib/tarot-egypt/content';
import {actorCanContentAction,type AdminActor} from '@/lib/tarot-egypt/staff-model';
import {CampaignBuilder} from './CampaignBuilder';
import {CatalogImageField} from './CatalogImageField';
import {btn,call,errorText,tx} from './LiveShared';
type Snapshot={revision:number;campaigns:Campaign[];preview:CampaignPreviewConfig};
type Draft={campaigns:Campaign[];origins:Record<string,string>};
const makeDraft=(campaigns:Campaign[]):Draft=>({campaigns,origins:Object.fromEntries(campaigns.map(c=>[c.id,c.id]))});
export function ScopedCampaignWorkspace({locale,actor,mediaEnabled,productsEnabled,onDirtyChange}:{locale:Lang;actor:AdminActor;mediaEnabled:boolean;productsEnabled:boolean;onDirtyChange?:(dirty:boolean)=>void}){
 const t=(a:string,e:string)=>tx(locale,a,e),[snapshot,setSnapshot]=useState<Snapshot|null>(null),[draft,setDraft]=useState<Draft|null>(null),[busy,setBusy]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState(''),lock=useRef(false),[draftGeneration,setDraftGeneration]=useState(0);
 const dirty=!!snapshot&&!!draft&&JSON.stringify(snapshot.campaigns)!==JSON.stringify(draft.campaigns),canSave=actorCanContentAction(actor,'campaignSave');
 async function load(){setDraftGeneration(v=>v+1);setBusy(true);setError('');try{const next=await call<Snapshot>({action:'campaignRead'});setSnapshot(next);setDraft(makeDraft(next.campaigns))}catch(e){setSnapshot(null);setDraft(null);setError(errorText(locale,e))}finally{setBusy(false)}}
 useEffect(()=>{void load()},[locale]);
 useEffect(()=>{onDirtyChange?.(dirty);return()=>onDirtyChange?.(false)},[dirty,onDirtyChange]);
 function change(campaigns:Campaign[]){setDraft(old=>old?{campaigns,origins:Object.fromEntries(Object.entries(old.origins).filter(([id])=>campaigns.some(c=>c.id===id)))}:old)}
 function rename(from:string,to:string){setDraft(old=>{if(!old)return old;const origins={...old.origins};const source=Object.prototype.hasOwnProperty.call(origins,from)?origins[from]:undefined;delete origins[from];if(source)Object.defineProperty(origins,to,{value:source,enumerable:true,configurable:true,writable:true});return {...old,origins}})}
 async function save(){if(!snapshot||!draft||!dirty||busy||lock.current||!canSave)return;lock.current=true;setBusy(true);setError('');setNotice('');try{await call({action:'campaignSave',revision:snapshot.revision,items:draft.campaigns.map(campaign=>({campaign,originalId:Object.prototype.hasOwnProperty.call(draft.origins,campaign.id)?draft.origins[campaign.id]:null}))});await load();setNotice(t('تم الحفظ','Saved'))}catch(e){setError(errorText(locale,e))}finally{lock.current=false;setBusy(false)}}
 return <div className="space-y-4">{error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-red-900">{error} <button type="button" className="underline ms-2" disabled={busy} onClick={()=>{if(dirty&&!window.confirm(t('تجاهل التعديلات وتحميل أحدث البيانات؟','Discard changes and load current data?')))return;setNotice('');void load()}}>{t('تحديث البيانات','Reload data')}</button></p>}{notice&&<p role="status">{notice}</p>}{snapshot&&draft?<><CampaignBuilder draftGeneration={draftGeneration} locale={locale} config={{...snapshot.preview,campaigns:draft.campaigns}} onChange={change} onRename={rename} actor={actor} busy={busy} mediaEnabled={mediaEnabled} productsEnabled={productsEnabled} renderImage={(value,onChange)=><CatalogImageField preserveDraft locale={locale} actor={actor} value={value} onChange={onChange}/>}/>{canSave&&<div className="sticky bottom-0 bg-white border rounded-xl p-3 flex gap-2"><button className={btn} disabled={busy||!dirty} onClick={()=>void save()}>{t('حفظ التعديلات','Save changes')}</button><button type="button" disabled={busy||!dirty} className="border rounded-xl px-3" onClick={()=>{if(snapshot&&window.confirm(t('تجاهل التعديلات؟','Discard changes?'))){setDraftGeneration(v=>v+1);setDraft(makeDraft(snapshot.campaigns))}}}>{t('إلغاء','Cancel')}</button></div>}</>:busy?<p role="status">{t('جارٍ التحميل','Loading')}</p>:<button className={btn} onClick={()=>void load()}>{t('إعادة المحاولة','Retry')}</button>}</div>;
}
