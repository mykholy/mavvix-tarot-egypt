'use client';
import {ctaHref} from '@/lib/tarot-egypt/cta-url';
import {useEffect,useRef,useState} from 'react';
import Link from './StoreLink';
import {ArrowUpRight,X} from 'lucide-react';
import type {Lang} from '@/lib/tarot-egypt/content';
import {isScheduled,type Marketing} from '@/lib/tarot-egypt/marketing-model';
import {Picture,tx,btn} from './LiveShared';
// Session-only preference cookie is a fallback when sessionStorage is unavailable.
// No long-lived tracking cookie: daily/weekly offers are suppressed if localStorage cannot persist.
const cookieKey=(key:string)=>/^te-(banner|popup)-[0-9a-f-]{36}$/i.test(key);
function cookieMarker(key:string){if(!cookieKey(key))return 0;try{return Number(document.cookie.split(';').map(x=>x.trim()).find(x=>x.startsWith(key+'='))?.slice(key.length+1)||0)||0}catch{return 0}}
function read(key:string,kind:'session'|'local'){let value=0;try{value=Number((kind==='session'?sessionStorage:localStorage).getItem(key)||0)||0}catch{if(kind==='local')return null}return kind==='session'?Math.max(value,cookieMarker(key)):value}
function write(key:string,kind:'session'|'local'){const now=Date.now();try{const storage=kind==='session'?sessionStorage:localStorage;storage.setItem(key,String(now));if(storage.getItem(key)===String(now))return true}catch{}if(kind==='session'&&cookieKey(key)){try{document.cookie=key+'='+now+'; Path=/; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');return cookieMarker(key)===now}catch{}}return false}
export function AnnouncementBar({locale,base,banner,legacy}:{locale:Lang;base:string;banner?:Marketing['banner'];legacy:string}){
 const t=(a:string,e:string)=>tx(locale,a,e),[dismissal,setDismissal]=useState<{key:string;hidden:boolean}|null>(null),key='te-banner-'+banner?.version;
 useEffect(()=>{setDismissal({key,hidden:!!read(key,'session')})},[key]);
 if(!banner)return legacy?<div className="text-center bg-[var(--te-accent)] text-[var(--te-on-accent)] text-xs p-2">{legacy}</div>:null;
 if(dismissal?.key!==key||dismissal.hidden||!isScheduled(banner.schedule,Date.now()))return null;
 const color={gold:'bg-[#E4CA92] text-[#160F24]',dark:'bg-[#281B36] text-white',ivory:'bg-[#F7F2E9] text-[#53152D]'}[banner.style];
 return <div className={'relative px-10 py-2 text-center text-xs sm:text-sm '+color} data-testid="marketing-banner"><div className={'flex flex-wrap gap-x-3 gap-y-1 items-center justify-center '+(banner.motion?'motion-safe:animate-[te-banner-enter_.5s_ease-out]':'')}><span className="break-words min-w-0">{banner.message[locale]}</span>{banner.cta&&<Link href={ctaHref(base+'/'+banner.cta.target,banner.cta.customUrl)} className="inline-flex items-center gap-1 underline font-semibold">{banner.cta.label[locale]}<ArrowUpRight size={14}/></Link>}</div>{banner.dismissible&&<button type="button" className="absolute end-2 top-1/2 -translate-y-1/2 p-1" aria-label={t('إغلاق الإعلان','Dismiss announcement')} onClick={()=>{write(key,'session');setDismissal({key,hidden:true})}}><X size={18}/></button>}</div>
}
export function MarketingPopup({locale,base,popup,view,blocked,brand}:{locale:Lang;base:string;popup?:Marketing['popup'];view:string;blocked:boolean;brand:string}){
 const t=(a:string,e:string)=>tx(locale,a,e),dialog=useRef<HTMLDialogElement>(null),[visible,setVisible]=useState(false),key='te-popup-'+popup?.version;
 useEffect(()=>{if(!popup||blocked||!popup.pages.some(p=>p===view)||!isScheduled(popup.schedule,Date.now()))return;const kind=popup.frequency==='session'?'session':'local',last=read(key,kind),interval=popup.frequency==='week'?604800000:86400000;if(last===null||last&&(kind==='session'||Date.now()-last<interval))return;const timer=setTimeout(()=>{if(!isScheduled(popup.schedule,Date.now())||document.querySelector('dialog[open]'))return;if(write(key,kind))setVisible(true)},popup.delaySeconds*1000);return()=>clearTimeout(timer)},[popup,blocked,view,key]);
 useEffect(()=>{if(visible&&!blocked&&!dialog.current?.open)dialog.current?.showModal();if(blocked&&visible)setVisible(false)},[visible,blocked]);
 if(!popup||!visible||blocked)return null;
 const close=()=>{dialog.current?.close();setVisible(false)};
 return <dialog ref={dialog} aria-label={t('عرض خاص','Special offer')} className="max-h-[90dvh] w-[min(92vw,760px)] max-w-none rounded-3xl overflow-y-auto bg-[#F7F2E9] text-[#160F24] backdrop:bg-black/65" onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}}><div className={'relative grid '+(popup.image?'sm:grid-cols-2':'')}><button type="button" autoFocus aria-label={t('إغلاق العرض','Close offer')} className="absolute end-3 top-3 z-10 rounded-full bg-white border size-10 grid place-items-center" onClick={close}><X size={20}/></button>{popup.image&&<Picture id={popup.image} alt="" className="aspect-[16/9] sm:aspect-auto sm:min-h-80"/>}<div className="min-w-0 p-6 sm:p-9 space-y-4"><p data-testid="marketing-popup-brand" className="text-xs text-[#806335] uppercase tracking-widest break-words pe-10">{brand}</p><h2 className="font-serif text-3xl sm:text-4xl break-words">{popup.title[locale]}</h2><p className="leading-7 text-[#655B6B] break-words whitespace-pre-line">{popup.body[locale]}</p>{popup.cta&&<Link href={ctaHref(base+'/'+popup.cta.target,popup.cta.customUrl)} className={btn+' w-full'} onClick={close}>{popup.cta.label[locale]}<ArrowUpRight size={18}/></Link>}<button type="button" className="text-sm underline underline-offset-4" onClick={close}>{t('متابعة التصفح','Continue browsing')}</button></div></div></dialog>
}
