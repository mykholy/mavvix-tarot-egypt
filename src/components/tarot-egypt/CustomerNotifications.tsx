'use client';

import {useEffect,useRef,useState,useId} from 'react';
import {Bell,CheckCheck,ChevronDown,RefreshCw,ShoppingBag,CalendarDays} from 'lucide-react';
import type {Lang} from '@/lib/tarot-egypt/content';
import type {NotificationFeed} from '@/lib/tarot-egypt/customer-notification-model';
import {call,tx,errorText,statusText} from './LiveShared';

export function CustomerNotifications({locale}:{locale:Lang}){
 const t=(a:string,e:string)=>tx(locale,a,e);
 const heading=useId(),content=useId(),generation=useRef(0);
 const [feed,setFeed]=useState<NotificationFeed|null>(null),[open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function request(body:object){
  const id=++generation.current;setBusy(true);setError('');
  try{const r=await call<{notifications:NotificationFeed}>(body);if(id===generation.current)setFeed(r.notifications)}
  catch(e){if(id===generation.current)setError(errorText(locale,e))}
  finally{if(id===generation.current)setBusy(false)}
 }
 const load=(page=1)=>request({action:'customerNotifications',page});
 useEffect(()=>{void load();return()=>{generation.current++}},[]);
 const caughtUp=feed?.unread===0;
 return <section aria-labelledby={heading} className="rounded-3xl border border-[#D8CCB9] bg-white overflow-hidden">
  <header className="p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4">
   <div className="flex gap-3 items-center min-w-0"><span className="shrink-0 size-12 grid place-items-center rounded-2xl bg-[#F7F2E9] text-[#806335]"><Bell size={23}/></span><div className="min-w-0"><p className="text-xs uppercase tracking-widest text-[#806335]">Member updates</p><h2 id={heading} className="font-serif text-xl sm:text-2xl">{t('الإشعارات','Notifications')}</h2><p aria-live="polite" className="text-xs text-[#655B6B] mt-1">{feed?caughtUp?t('أنتِ على اطلاع بكل التحديثات','All caught up'):new Intl.NumberFormat(locale==='ar'?'ar-EG':'en-EG').format(feed.unread)+' '+t('غير مقروء','unread'):busy?t('جارٍ التحميل','Loading updates'):t('تحديثات الطلبات والحجوزات','Order and appointment updates')}</p></div></div>
   <button type="button" aria-expanded={open} aria-controls={content} onClick={()=>{setOpen(v=>!v);if(!open&&!busy)void load()}} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#D8CCB9] px-4 py-2 text-sm">{open?t('إخفاء التحديثات','Hide updates'):t('عرض التحديثات','Show updates')}<ChevronDown size={16} className={open?'rotate-180':''}/></button>
  </header>
  {open&&<div id={content} className="border-t border-[#D8CCB9] p-4 sm:p-6 space-y-4">
   <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm text-[#655B6B]">{t('تحديثات الطلبات والحجوزات المحفوظة في حسابك فقط.','Updates for requests saved to your account only.')}</p><div className="flex flex-wrap gap-2"><button type="button" disabled={busy} className="min-h-11 rounded-xl border px-3 flex items-center gap-2 text-sm disabled:opacity-50" onClick={()=>void load(feed?.page??1)}><RefreshCw size={16}/>{t('تحديث','Refresh')}</button><button type="button" disabled={busy||!feed?.unread} className="min-h-11 rounded-xl bg-[#160F24] text-white px-3 flex items-center gap-2 text-sm disabled:opacity-40" onClick={()=>{if(feed?.latestId)void request({action:'customerNotificationsRead',through:feed.latestId})}}><CheckCheck size={16}/>{t('تحديد الكل كمقروء','Mark all as read')}</button></div></div>
   {error&&<p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
   {!feed&&busy?<p role="status">{t('جارٍ التحميل','Loading updates')}</p>:feed?.items.length?<ul className="space-y-2" aria-busy={busy}>{feed.items.map(n=><li key={n.id} className={'rounded-2xl border p-3 sm:p-4 flex gap-3 min-w-0 '+(n.unread?'border-[#C5A36A] bg-[#F7F2E9]':'border-[#D8CCB9] bg-white')}><span className="size-10 shrink-0 rounded-full bg-white border grid place-items-center text-[#806335]">{n.kind==='order'?<ShoppingBag size={18}/>:<CalendarDays size={18}/>}</span><div className="min-w-0 grow"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">{n.kind==='order'?t('تحديث الطلب','Order update'):t('تحديث الحجز','Appointment update')}</strong>{n.unread&&<span className="text-xs font-semibold text-[#806335]">{t('جديد','New')}</span>}</div><p className="mt-1 text-sm">{statusText(locale,n.status)}</p><p dir="ltr" className="text-xs mt-1 break-all text-start text-[#655B6B]">{n.reference}</p><time dateTime={n.at} className="block mt-2 text-xs text-[#655B6B]">{new Date(n.at).toLocaleString(locale==='ar'?'ar-EG':'en-GB',{timeZone:'Africa/Cairo'})}</time></div></li>)}</ul>:feed?<div className="rounded-2xl bg-[#F7F2E9] p-6 text-center text-sm"><Bell className="mx-auto mb-2 text-[#806335]"/>{t('لا توجد تحديثات بعد','No updates yet')}</div>:null}
   {feed&&feed.pages>1&&<nav aria-label={t('صفحات الإشعارات','Notification pages')} className="flex justify-between items-center gap-2 text-sm"><button type="button" className="min-h-11 rounded-xl border px-3 disabled:opacity-40" disabled={busy||feed.page<=1} onClick={()=>void load(feed.page-1)}>{t('السابق','Previous')}</button><span>{feed.page} / {feed.pages}</span><button type="button" className="min-h-11 rounded-xl border px-3 disabled:opacity-40" disabled={busy||feed.page>=feed.pages} onClick={()=>void load(feed.page+1)}>{t('التالي','Next')}</button></nav>}
  </div>}
 </section>;
}
