'use client';
import type {ReactNode} from 'react';
import {AlertCircle,CheckCircle2,LoaderCircle,Save,PencilLine,Info} from 'lucide-react';
import type {Lang} from '@/lib/tarot-egypt/content';
import {tx,btn} from './LiveShared';
type Props={locale:Lang;dirty:boolean;pending:boolean;message?:string;failed?:boolean;disabled?:boolean;onSave:()=>void;onCancel?:()=>void;children?:ReactNode};
export function AdminFormActions({locale,dirty,pending,message,failed,disabled,onSave,onCancel,children}:Props){
 const t=(a:string,e:string)=>tx(locale,a,e);
 const state=pending?'pending':failed?'error':dirty?'dirty':message?'notice':'idle';
 const title=pending?t('جارٍ الحفظ أو التحديث…','Saving or refreshing…'):failed?t('تعذر إتمام العملية','Action unsuccessful'):dirty?t('توجد تعديلات غير محفوظة','Unsaved changes'):message?t('تحديث الإدارة','Admin update'):t('لا توجد تعديلات','No unsaved changes');
 const description=!pending&&message?message:dirty&&!failed&&!pending?t('احفظي التعديلات لتطبيقها على الموقع.','Save changes to apply them to the website.'):null;
 const Icon=pending?LoaderCircle:failed?AlertCircle:dirty?PencilLine:message?Info:CheckCircle2;
 const tone=failed?'border-red-200 bg-red-50 text-red-900':dirty?'border-[#E8D3A0] bg-[#FBF7EC] text-[#725623]':'border-[#E5DDEB] bg-[#FAF8FC] text-[#573B72]';
 return <div data-testid="admin-form-feedback" data-state={state} className="sticky bottom-0 z-10 rounded-2xl border border-[#DAD3E2] bg-white shadow-sm p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-wrap items-center justify-between gap-3" aria-busy={pending}>
 <div className="flex items-center gap-3 min-w-0 flex-1 basis-48"><span className={'size-10 shrink-0 grid place-items-center rounded-xl border '+tone}><Icon size={19} aria-hidden="true" className={pending?'motion-safe:animate-spin':''}/></span><div role={failed&&!pending?'alert':'status'} className="min-w-0 break-words"><p className={'text-sm font-semibold '+(failed?'text-red-900':'text-[#241D2C]')}>{title}</p>{description&&<p className={'text-xs mt-1 '+(failed?'text-red-800':'text-[#655B6B]')}>{description}</p>}</div></div>
 <div className="flex flex-wrap gap-2 items-center">{children}{onCancel&&<button type="button" className="border rounded-xl px-4 min-h-11" disabled={pending} onClick={onCancel}>{t('إلغاء','Cancel')}</button>}{dirty&&<button type="button" className={btn} aria-label={t('حفظ التعديلات','Save changes')} disabled={pending||disabled||!dirty} onClick={onSave}><Save size={17} aria-hidden="true"/>{pending?t('جارٍ الحفظ…','Saving…'):t('حفظ التعديلات','Save changes')}</button>}</div>
 </div>;
}
