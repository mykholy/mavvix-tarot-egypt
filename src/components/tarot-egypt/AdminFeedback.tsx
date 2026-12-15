'use client';
import {useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {useAdminToastHost} from './AdminToastProvider';
import {CheckCircle2,AlertCircle,Inbox,X,type LucideIcon} from 'lucide-react';
export function AdminEmptyState({title,description,icon:Icon=Inbox,children}:{title:string;description?:string;icon?:LucideIcon;children?:ReactNode}){
 return <div data-testid="admin-empty-state" className="rounded-2xl border border-dashed border-[#DAD3E2] bg-[#FAF8FC] p-6 sm:p-9 text-center min-w-0"><span className="mx-auto grid place-items-center size-12 rounded-2xl border border-[#E5DDEB] bg-white text-[#806335]"><Icon size={24} aria-hidden="true"/></span><p className="mt-3 font-semibold break-words">{title}</p>{description&&<p className="mt-2 text-sm text-[#655B6B] break-words">{description}</p>}{children&&<div className="mt-4 flex flex-wrap justify-center gap-2">{children}</div>}</div>;
}
export function AdminLoadingState({label,kind='rows'}:{label:string;kind?:'rows'|'grid'}){
 return <div role="status" data-testid="admin-loading-state" className="rounded-2xl border border-[#E5DDEB] bg-white p-4"><p className="text-sm font-medium">{label}</p><div aria-hidden="true" className={'mt-4 motion-safe:animate-pulse '+(kind==='grid'?'grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3':'space-y-3')}>{Array.from({length:kind==='grid'?8:3},(_,i)=><div key={i} className={'rounded-xl bg-[#F4F1F7] '+(kind==='grid'?'aspect-square':'h-12')}/>)}</div></div>;
}
export function AdminNotice({message,tone='success',dismissLabel,onDismiss}:{message:string;tone?:'success'|'error';dismissLabel:string;onDismiss:()=>void}){
 const Icon=tone==='success'?CheckCircle2:AlertCircle;
 const host=useAdminToastHost(),[anchor,setAnchor]=useState<HTMLDivElement|null>(null);
 const notice=<div data-testid="admin-notice" className={'rounded-xl border p-3 flex items-start gap-3 min-w-0 '+(tone==='success'?'border-emerald-200 bg-emerald-50 text-emerald-900':'border-red-200 bg-red-50 text-red-900')}><Icon size={20} aria-hidden="true" className="shrink-0 mt-2"/><p role={tone==='error'?'alert':'status'} className="flex-1 min-w-0 break-words text-sm py-2">{message}</p><button type="button" aria-label={dismissLabel} className="shrink-0 size-11 rounded-lg grid place-items-center hover:bg-black/5" onClick={onDismiss}><X size={17} aria-hidden="true"/></button></div>;
 // Keep actionable errors and notices inside native dialogs in their original context.
 return <div ref={setAnchor} className="contents">{tone==='success'&&host&&anchor&&!anchor.closest('dialog')?createPortal(notice,host):notice}</div>;
}
