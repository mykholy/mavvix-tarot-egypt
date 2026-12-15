'use client';
import {useEffect,useId,useRef} from 'react';
import {Trash2} from 'lucide-react';
import type {Lang} from '@/lib/tarot-egypt/content';
import {tx} from './LiveShared';
export function AdminRemoveDialog({locale,onCancel,onConfirm}:{locale:Lang;onCancel:()=>void;onConfirm:()=>void}){
 const ref=useRef<HTMLDialogElement>(null),cancel=useRef<HTMLButtonElement>(null),title=useId(),description=useId(),t=(a:string,e:string)=>tx(locale,a,e);
 useEffect(()=>{const el=ref.current;if(!el)return;if(!el.open)el.showModal();cancel.current?.focus();return()=>{if(el.open)el.close();}},[]);
 return <dialog ref={ref} dir={locale==='ar'?'rtl':'ltr'} aria-labelledby={title} aria-describedby={description} onCancel={e=>{e.preventDefault();onCancel()}} className="m-auto w-[min(92vw,440px)] max-w-none rounded-3xl border border-[#E5DDEB] bg-white p-5 sm:p-7 text-[#241D2C] shadow-2xl backdrop:bg-[#160F24]/60">
 <div className="size-12 grid place-items-center rounded-2xl border border-red-200 bg-red-50 text-red-800"><Trash2 size={24} aria-hidden="true"/></div>
 <h2 id={title} className="mt-4 font-serif text-2xl font-semibold">{t('حذف هذا العنصر؟','Remove this item?')}</h2>
 <p id={description} className="mt-2 text-sm leading-6 text-[#655B6B]">{t('سيُحذف العنصر من المسودة فقط. لن تتغير البيانات المحفوظة حتى تضغطي حفظ التعديلات.','The item will be removed from the draft only. Saved data remains unchanged until you select Save changes.')}</p>
 <div className="mt-6 flex flex-wrap justify-end gap-2"><button ref={cancel} type="button" onClick={onCancel} className="min-h-11 rounded-xl border border-[#DAD3E2] bg-white px-4 text-sm font-medium">{t('إلغاء','Cancel')}</button><button type="button" onClick={onConfirm} className="min-h-11 rounded-xl bg-red-800 text-white px-4 text-sm font-semibold">{t('حذف من المسودة','Remove from draft')}</button></div></dialog>;
}
