'use client';
import {useLayoutEffect,useRef,type ReactNode} from 'react';
import {X,ShoppingBag,LockKeyhole} from 'lucide-react';
import type {Lang} from '@/lib/tarot-egypt/content';
import {tx} from './LiveShared';
export function CheckoutDrawer({locale,brand,count,busy,onClose,children}:{locale:Lang;brand:string;count:number;busy:boolean;onClose:()=>void;children:ReactNode}){
 const t=(a:string,e:string)=>tx(locale,a,e),ref=useRef<HTMLDialogElement>(null),closeRef=useRef<HTMLButtonElement>(null);
 useLayoutEffect(()=>{const d=ref.current;if(!d)return;const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;const overflow=document.body.style.overflow;
  d.showModal();document.body.style.overflow='hidden';closeRef.current?.focus({preventScroll:true});
  return()=>{if(d.open)d.close();document.body.style.overflow=overflow;if(previous?.isConnected)previous.focus({preventScroll:true});};
 },[]);
 return <dialog data-testid="store-checkout-drawer" ref={ref} aria-label={t('سلة التسوق','Shopping bag')} aria-modal="true" onCancel={e=>{e.preventDefault();if(!busy)onClose()}} onClick={e=>{if(e.target===e.currentTarget&&!busy)onClose()}} className="fixed inset-y-0 start-auto end-0 m-0 h-[100dvh] max-h-none w-full max-w-[40rem] overflow-hidden border-0 bg-[#F7F2E9] text-[#160F24] p-0 shadow-2xl backdrop:bg-black/60">
 <div className="flex h-full min-h-0 flex-col" dir={locale==='ar'?'rtl':'ltr'}>
 <header className="shrink-0 border-b border-[#D8CCB9] bg-white px-4 sm:px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-4"><div className="flex items-center justify-between gap-3"><div className="flex items-center gap-3 min-w-0"><span className="size-11 shrink-0 grid place-items-center rounded-full bg-[var(--te-primary,#160F24)] text-[var(--te-on-primary,#E4CA92)]"><ShoppingBag size={21}/></span><div><p className="text-[10px] tracking-wide text-[#806335] break-words">{brand}</p><h2 className="font-serif text-xl sm:text-2xl">{t('حقيبة التسوق','Shopping bag')}</h2><p className="text-xs text-[#655B6B]" aria-live="polite">{count} {t('قطعة','items')}</p></div></div><button ref={closeRef} type="button" disabled={busy} aria-label={t('إغلاق','Close')} onClick={onClose} className="size-11 shrink-0 rounded-full border border-[#D8CCB9] bg-white grid place-items-center disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[#806335]"><X size={21}/></button></div></header>
 <div data-testid="checkout-scroll" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">{children}</div>
 <footer className="shrink-0 border-t border-[#D8CCB9] bg-white px-4 py-3 pb-[max(.75rem,env(safe-area-inset-bottom))] flex justify-center items-center gap-2 text-[11px] text-[#655B6B]"><LockKeyhole size={14}/>{t('لا يتم تحصيل أي دفع تلقائياً','No automatic payment is collected')}</footer>
 </div></dialog>
}
