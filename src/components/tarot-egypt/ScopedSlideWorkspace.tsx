'use client';
import {useEffect,useRef,useState} from 'react';
import {SlideEditor} from './SlideEditor';
import {actorCanContentAction,type AdminActor} from '@/lib/tarot-egypt/staff-model';
import type {SlideValue} from '@/lib/tarot-egypt/scoped-content-model';
import type {Lang} from '@/lib/tarot-egypt/content';
import {btn,call,errorText,tx} from './LiveShared';
type Snapshot={revision:number;value:SlideValue};
export function ScopedSlideWorkspace({locale,actor,mediaEnabled,onDirtyChange}:{locale:Lang;actor:AdminActor;mediaEnabled:boolean;onDirtyChange?:(dirty:boolean)=>void}){
 const t=(a:string,e:string)=>tx(locale,a,e),[data,setData]=useState<Snapshot|null>(null),[draft,setDraft]=useState<SlideValue|null>(null),[selected,setSelected]=useState<string|null>(null),[busy,setBusy]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState(''),lock=useRef(false);
 const dirty=!!data&&!!draft&&JSON.stringify(data.value)!==JSON.stringify(draft),canSave=actorCanContentAction(actor,'contentSlideSave');
 async function load(){setBusy(true);setError('');try{const next=await call<Snapshot>({action:'contentSlideRead'});setData(next);setDraft(next.value)}catch(e){setData(null);setDraft(null);setError(errorText(locale,e))}finally{setBusy(false)}}
 useEffect(()=>{void load()},[locale]);
 useEffect(()=>{onDirtyChange?.(dirty);return()=>onDirtyChange?.(false)},[dirty,onDirtyChange]);
 async function save(){if(!data||!draft||!dirty||busy||lock.current||!canSave)return;lock.current=true;setBusy(true);setError('');setNotice('');try{await call({action:'contentSlideSave',revision:data.revision,value:draft});await load();setNotice(t('تم الحفظ','Saved'))}catch(e){setError(errorText(locale,e))}finally{lock.current=false;setBusy(false)}}
 return <div className="space-y-4">{error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-red-900">{error} <button type="button" className="underline ms-2" disabled={busy} onClick={()=>{if(dirty&&!window.confirm(t('تجاهل التعديلات وتحميل أحدث البيانات؟','Discard changes and load current data?')))return;setSelected(null);setNotice('');void load()}}>{t('تحديث البيانات','Reload data')}</button></p>}{notice&&<p role="status">{notice}</p>}{data&&draft?<><SlideEditor locale={locale} value={draft} actor={actor} mediaEnabled={mediaEnabled} busy={busy} persistedIds={data.value.slides.map(s=>s.id)} selected={selected} onSelect={setSelected} onChange={patch=>setDraft(old=>old?{...old,...patch}:old)} onRemove={id=>{if(window.confirm(t('حذف الشريحة؟','Delete slide?'))){setDraft(old=>old?{...old,slides:old.slides.filter(s=>s.id!==id)}:old);setSelected(null)}}}/>{canSave&&<div className="sticky bottom-0 bg-white border rounded-xl p-3 flex gap-2"><button className={btn} disabled={busy||!dirty} onClick={()=>void save()}>{t('حفظ التعديلات','Save changes')}</button><button type="button" disabled={busy||!dirty} className="border rounded-xl px-3" onClick={()=>{if(data&&window.confirm(t('تجاهل التعديلات؟','Discard changes?'))){setDraft(data.value);setSelected(null)}}}>{t('إلغاء','Cancel')}</button></div>}</>:busy?<p role="status">{t('جارٍ التحميل','Loading')}</p>:<button className={btn} onClick={()=>void load()}>{t('إعادة المحاولة','Retry')}</button>}</div>;
}
