'use client';
import type {PixelRuntimeStatus} from '@/lib/tarot-egypt/ad-pixel-settings';
import {useEffect,useRef,useState} from 'react';
import {AdPixelSettingsEditor} from './AdPixelSettingsEditor';
import {actorCanContentAction,type AdminActor} from '@/lib/tarot-egypt/staff-model';
import type {AdPixelSettings} from '@/lib/tarot-egypt/ad-pixel-settings';
import type {Lang} from '@/lib/tarot-egypt/content';
import {btn,call,errorText,tx} from './LiveShared';
type Snapshot={revision:number;value:AdPixelSettings};
export function ScopedAdPixelWorkspace({locale,actor,mediaEnabled,onDirtyChange,pixelRuntime}:{locale:Lang;actor:AdminActor;mediaEnabled:boolean;pixelRuntime:PixelRuntimeStatus;onDirtyChange?:(dirty:boolean)=>void}){
 const t=(a:string,e:string)=>tx(locale,a,e),[data,setData]=useState<Snapshot|null>(null),[draft,setDraft]=useState<AdPixelSettings|null>(null),[busy,setBusy]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState(''),lock=useRef(false),[draftGeneration,setDraftGeneration]=useState(0);
 const canSave=actorCanContentAction(actor,'adPixelSave');
 const dirty=!!data&&!!draft&&JSON.stringify(data.value)!==JSON.stringify(draft);
 async function load(){setBusy(true);setError('');try{const next=await call<Snapshot>({action:'adPixelRead'});setData(next);setDraft(next.value)}catch(e){setData(null);setDraft(null);setError(errorText(locale,e))}finally{setBusy(false)}}
 useEffect(()=>{void load()},[locale]);
 useEffect(()=>{onDirtyChange?.(dirty);return()=>onDirtyChange?.(false)},[dirty,onDirtyChange]);
 async function save(){if(!data||!draft||!dirty||busy||lock.current||!canSave)return;lock.current=true;setBusy(true);setError('');setNotice('');try{await call({action:'adPixelSave',revision:data.revision,value:draft});await load();setNotice(t('تم الحفظ','Saved'))}catch(e){setError(errorText(locale,e))}finally{lock.current=false;setBusy(false)}}
 return <div className="space-y-4">{error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-red-900">{error} <button type="button" className="underline ms-2" disabled={busy} onClick={()=>{if(dirty&&!window.confirm(t('تجاهل التعديلات وتحميل أحدث البيانات؟','Discard changes and load current data?')))return;setNotice('');void load()}}>{t('تحديث البيانات','Reload data')}</button></p>}{notice&&<p role="status">{notice}</p>}{draft?<><AdPixelSettingsEditor pixelRuntime={pixelRuntime} key={draftGeneration} locale={locale} value={draft} actor={actor} saved={data?.value} mediaEnabled={mediaEnabled} busy={busy} onChange={setDraft}/>{canSave&&<div className="sticky bottom-0 bg-white border rounded-xl p-3 flex gap-2"><button className={btn} disabled={busy||!dirty} onClick={()=>void save()}>{t('حفظ التعديلات','Save changes')}</button><button type="button" disabled={busy||!dirty} className="border rounded-xl px-3" onClick={()=>{if(data&&window.confirm(t('تجاهل التعديلات؟','Discard changes?'))){setDraftGeneration(v=>v+1);setDraft(data.value)}}}>{t('إلغاء','Cancel')}</button></div>}</>:busy?<p role="status">{t('جارٍ التحميل','Loading')}</p>:<button className={btn} onClick={()=>void load()}>{t('إعادة المحاولة','Retry')}</button>}</div>;
}
