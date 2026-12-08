'use client';
import {useState} from 'react';
import {Gift,ShieldCheck} from 'lucide-react';
import type {Lang} from '@/lib/tarot-egypt/content';
import type {LiveConfig} from '@/lib/tarot-egypt/live-model';
import type {LoyaltySettings} from '@/lib/tarot-egypt/loyalty-model';
import {tx,cash,field} from './LiveShared';
// Keep the typed draft separate from the persisted integer value.
function BoundedNumber({value,min,max,scale=1,onChange}:{value:number;min:number;max:number;scale?:number;onChange:(value:number)=>void}){
 const [draft,setDraft]=useState<string|null>(null);
 const parse=(raw:string)=>{
  const normalized=raw.trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-0x660)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-0x6f0)).replace('٫','.');
  if(!(scale===1?/^\d+$/:/^\d+(?:\.\d{0,2})?$/).test(normalized))return null;
  const n=Math.round(Number(normalized)*scale);return Number.isSafeInteger(n)?n:null;
 };
 const n=draft===null?value:parse(draft);
 return <input className={field} type="text" inputMode={scale===1?'numeric':'decimal'} dir="ltr" maxLength={12} value={draft??String(value/scale)}
 aria-invalid={draft!==null&&draft!==''&&(n===null||n<min||n>max)}
 onChange={e=>{const raw=e.currentTarget.value;setDraft(raw);const next=parse(raw);if(next!==null&&next>=min&&next<=max)onChange(next)}}
 onBlur={e=>{const next=parse(e.currentTarget.value);if(next!==null)onChange(Math.min(max,Math.max(min,next)));setDraft(null)}}/>;
}
export function LoyaltyEditor({locale,config,onChange}:{locale:Lang;config:LiveConfig;onChange:(v:LoyaltySettings)=>void}){
 const t=(a:string,e:string)=>tx(locale,a,e),v=config.loyalty??{enabled:false,spendPerPoint:10000},reward=v.redemption??{enabled:false,valuePerPoint:100,maxPercent:10};
 return <section className="space-y-5"><header className="rounded-3xl bg-[#160F24] p-6 sm:p-8 text-white"><Gift size={32} className="text-[#E4CA92]"/><p className="mt-3 uppercase tracking-widest text-xs text-[#E4CA92]">Member rewards</p><h2 className="font-serif text-3xl mt-2">{t('برنامج الولاء','Loyalty points')}</h2><p className="text-sm mt-2 text-[#D8C9DE]">{t('رصيد نقاط حقيقي مرتبط بالطلبات المدفوعة والمكتملة.','A real points balance tied to verified, completed orders.')}</p></header><div className="grid lg:grid-cols-2 gap-4"><div className="rounded-2xl border bg-white p-5 space-y-4"><label className="flex gap-2 items-center"><input type="checkbox" checked={v.enabled} onChange={e=>onChange({...v,enabled:e.target.checked})}/>{t('تفعيل كسب النقاط للطلبات الجديدة','Enable earning on new orders')}</label><label className="block text-sm">{t('قيمة المشتريات لكل نقطة (جنيه)','Item spend per point (EGP)')}<BoundedNumber value={v.spendPerPoint} min={100} max={1000000} scale={100} onChange={spendPerPoint=>onChange({...v,spendPerPoint})}/></label><p className="text-sm">{t('نقطة واحدة لكل','One point per')} {cash(locale,v.spendPerPoint)}</p><p className="text-xs text-[#655B6B]">{t('احفظي التغييرات من أعلى اللوحة.','Use Save changes at the top of the admin.')}</p></div><div className="rounded-2xl border bg-[#F7F2E9] p-5 space-y-3"><ShieldCheck size={24} className="text-[#806335]"/><h3 className="font-serif text-xl">{t('قواعد البرنامج','Program rules')}</h3><p className="text-sm">{t('يُحسب الرصيد من قيمة المنتجات بعد الخصومات دون الشحن، عند اكتمال الطلب والتحقق من الدفع. يجب حفظ الطلب في حساب العميل أثناء الشراء.','Points use net item spend excluding delivery, once the saved order is completed and payment verified.')}</p><p className="text-sm">{t('تغيير القاعدة يؤثر على الطلبات الجديدة فقط. إلغاء التحقق يعلق النقاط. يمكن تفعيل الاستبدال كخصم فقط.','Rule changes apply to new orders only. Reversing payment verification suspends points. Redemption can be enabled as a discount only.')}</p></div></div><div className="rounded-2xl bg-white border p-5 space-y-4"><h3 className="font-serif text-xl">{t('قواعد الاستبدال','Redemption rules')}</h3><label className="flex gap-2 items-center"><input type="checkbox" checked={reward.enabled} onChange={e=>onChange({...v,redemption:{...reward,enabled:e.target.checked}})}/>{t('تفعيل الاستبدال','Enable redemption')}</label><div className="grid sm:grid-cols-2 gap-3"><label>{t('قيمة النقطة بالجنيه','Point value (EGP)')}<BoundedNumber value={reward.valuePerPoint} min={1} max={10000} scale={100} onChange={valuePerPoint=>onChange({...v,redemption:{...reward,valuePerPoint}})}/></label><label>{t('أقصى نسبة خصم','Maximum discount %')}<BoundedNumber value={reward.maxPercent} min={1} max={50} onChange={maxPercent=>onChange({...v,redemption:{...reward,maxPercent}})}/></label></div><p className="text-sm">{t('لا يجمع مع العروض أو المنتجات غير المؤكدة. لا يوجد تحويل نقدي.','Cannot combine with promotions or request-only items. No cash conversion.')}</p></div></section>
}
