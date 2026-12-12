'use client';
import type {ReactNode} from 'react';
import {AlertCircle,CheckCircle2,LoaderCircle,Save} from 'lucide-react';
import type {Lang} from '@/lib/tarot-egypt/content';
import {tx,btn} from './LiveShared';
type Props={locale:Lang;dirty:boolean;pending:boolean;message?:string;failed?:boolean;disabled?:boolean;onSave:()=>void;onCancel?:()=>void;children?:ReactNode};
export function AdminFormActions({locale,dirty,pending,message,failed,disabled,onSave,onCancel,children}:Props){
 const t=(a:string,e:string)=>tx(locale,a,e);
 const status=pending?t('جارٍ الحفظ…','Saving…'):message||(dirty?t('توجد تعديلات غير محفوظة','Unsaved changes'):t('لا توجد تعديلات','No unsaved changes'));
 return <div className="sticky bottom-0 z-10 rounded-xl border border-[#D8CCB9] bg-white/95 shadow-sm backdrop-blur p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-wrap items-center justify-between gap-3" aria-busy={pending}>
 <p role="status" aria-live="polite" className={'flex items-center gap-2 min-w-0 flex-1 basis-40 text-sm break-words '+(failed?'text-red-800':'text-[#655B6B]')}>{pending?<LoaderCircle size={18} className="motion-safe:animate-spin shrink-0" aria-hidden="true"/>:failed?<AlertCircle size={18} className="shrink-0" aria-hidden="true"/>:message&&!dirty?<CheckCircle2 size={18} className="text-emerald-700 shrink-0" aria-hidden="true"/>:null}{status}</p>
 <div className="flex flex-wrap gap-2 items-center">{children}{onCancel&&<button type="button" className="border rounded-xl px-4 min-h-11" disabled={pending} onClick={onCancel}>{t('إلغاء','Cancel')}</button>}<button type="button" className={btn} aria-label={t('حفظ التعديلات','Save changes')} disabled={pending||disabled||!dirty} onClick={onSave}><Save size={17} aria-hidden="true"/>{pending?t('جارٍ الحفظ…','Saving…'):failed?t('إعادة المحاولة','Retry save'):t('حفظ التعديلات','Save changes')}</button></div>
 </div>;
}
