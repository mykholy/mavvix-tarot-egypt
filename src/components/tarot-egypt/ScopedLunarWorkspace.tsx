'use client';
import {useEffect,useRef,useState} from 'react';
import {LunarZodiacEditor} from './LunarZodiacEditor';
import {actorCanCapability,type AdminActor} from '@/lib/tarot-egypt/staff-model';
import type {LunarZodiac} from '@/lib/tarot-egypt/lunar-zodiac';
import type {Lang} from '@/lib/tarot-egypt/content';
import {btn,call,errorText,tx} from './LiveShared';
type Snapshot={revision:number;value:LunarZodiac};
export function ScopedLunarWorkspace({locale,actor,mediaEnabled,onDirtyChange}:{locale:Lang;actor:AdminActor;mediaEnabled:boolean;onDirtyChange?:(dirty:boolean)=>void}){
 const t=(a:string,e:string)=>tx(locale,a,e),[data,setData]=useState<Snapshot|null>(null),[draft,setDraft]=useState<LunarZodiac|null>(null),[busy,setBusy]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState(''),lock=useRef(false);
 const canCopy=actorCanCapability(actor,'contentLunarCopyEdit'),canVisibility=actorCanCapability(actor,'contentLunarVisibility'),canMedia=mediaEnabled&&actorCanCapability(actor,'contentLunarMediaEdit');
 const dirty=!!data&&!!draft&&JSON.stringify(data.value)!==JSON.stringify(draft);
 async function load(){setBusy(true);setError('');try{const next=await call<Snapshot>({action:'contentLunarRead'});setData(next);setDraft(next.value)}catch(e){setData(null);setDraft(null);setError(errorText(locale,e))}finally{setBusy(false)}}
 useEffect(()=>{void load()},[locale]);
 useEffect(()=>{onDirtyChange?.(dirty);return()=>onDirtyChange?.(false)},[dirty,onDirtyChange]);
 async function save(){if(!data||!draft||!dirty||busy||lock.current||!(canCopy||canVisibility||canMedia))return;lock.current=true;setBusy(true);setError('');setNotice('');try{await call({action:'contentLunarSave',revision:data.revision,value:draft});await load();setNotice(t('تم الحفظ','Saved'))}catch(e){setError(errorText(locale,e))}finally{lock.current=false;setBusy(false)}}
 return <div className="space-y-4">{error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-red-900">{error}</p>}{notice&&<p role="status">{notice}</p>}{draft?<><LunarZodiacEditor locale={locale} value={draft} actor={actor} canCopy={canCopy&&!busy} canVisibility={canVisibility&&!busy} canMedia={canMedia&&!busy} onChange={setDraft}/>{(canCopy||canVisibility||canMedia)&&<div className="sticky bottom-0 bg-white border rounded-xl p-3 flex gap-2"><button className={btn} disabled={busy||!dirty} onClick={()=>void save()}>{t('حفظ التعديلات','Save changes')}</button><button type="button" disabled={busy||!dirty} className="border rounded-xl px-3" onClick={()=>{if(data&&window.confirm(t('تجاهل التعديلات؟','Discard changes?')))setDraft(data.value)}}>{t('إلغاء','Cancel')}</button></div>}</>:busy?<p role="status">{t('جارٍ التحميل','Loading')}</p>:<button className={btn} onClick={()=>void load()}>{t('إعادة المحاولة','Retry')}</button>}</div>;
}
