'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {AlertCircle,ShieldCheck} from 'lucide-react';
import type {Lang} from '@/lib/tarot-egypt/content';
type Request={title:string;description?:string;danger?:boolean;run:()=>void};
function Confirmation({locale,request,onCancel,onConfirm,disabled}:{locale:Lang;request:Request;onCancel:()=>void;onConfirm:()=>void;disabled:boolean}){
 const ref=useRef<HTMLDialogElement>(null),cancel=useRef<HTMLButtonElement>(null),title=useId(),description=useId();
 const Icon=request.danger?AlertCircle:ShieldCheck;
 useEffect(()=>{const el=ref.current;if(!el)return;const previous=document.activeElement;if(!el.open)el.showModal();cancel.current?.focus();return()=>{if(el.open)el.close();if(previous instanceof HTMLElement&&previous.isConnected)previous.focus();}},[]);
 return <dialog ref={ref} dir={locale==='ar'?'rtl':'ltr'} aria-labelledby={title} aria-describedby={request.description?description:undefined} onCancel={e=>{e.preventDefault();onCancel()}} className="m-auto w-[min(92vw,440px)] max-w-none rounded-3xl border border-[#DAD3E2] bg-white p-5 sm:p-7 text-[#241D2C] shadow-2xl backdrop:bg-[#160F24]/60">
 <div className={'size-12 grid place-items-center rounded-2xl border '+(request.danger?'border-red-200 bg-red-50 text-red-800':'border-[#E5DDEB] bg-[#FAF8FC] text-[#573B72]')}><Icon size={24} aria-hidden="true"/></div><h2 id={title} className="mt-4 font-serif text-xl font-semibold break-words">{request.title}</h2>{request.description&&<p id={description} className="mt-2 text-sm leading-6 text-[#655B6B]">{request.description}</p>}
 <div className="mt-6 flex flex-wrap justify-end gap-2"><button ref={cancel} type="button" onClick={onCancel} className="min-h-11 rounded-xl border border-[#DAD3E2] bg-white px-4 text-sm font-medium">{locale==='ar'?'إلغاء':'Cancel'}</button><button type="button" disabled={disabled} onClick={onConfirm} className={'min-h-11 rounded-xl px-4 text-sm font-semibold text-white disabled:opacity-50 '+(request.danger?'bg-red-800':'bg-[#573B72]')}>{locale==='ar'?'تأكيد الإجراء':'Confirm action'}</button></div></dialog>;
}
export function useAdminConfirmation(locale:Lang,disabled=false){
 const [request,setRequest]=useState<Request|null>(null);
 const ask=(next:Request)=>{if(!disabled)setRequest(next)};
 const dialog=request?<Confirmation locale={locale} request={request} disabled={disabled} onCancel={()=>setRequest(null)} onConfirm={()=>{if(disabled)return;setRequest(null);request.run()}}/>:null;
 return {ask,dialog};
}
