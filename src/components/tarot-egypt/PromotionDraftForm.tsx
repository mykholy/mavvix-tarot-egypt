'use client';
import {useState} from 'react';
import type {Lang} from '@/lib/tarot-egypt/content';
import type {PromotionRule} from '@/lib/tarot-egypt/promotion-model';
import {tx,field,btn} from './LiveShared';
export type PromotionTarget={id:string;name:{ar:string;en:string}};
export function PromotionDraftForm({locale,draft,onChange,targets,busy,onSave,onCancel}:{locale:Lang;draft:PromotionRule;onChange:(rule:PromotionRule)=>void;targets:{category:PromotionTarget[];product:PromotionTarget[]};busy:boolean;onSave:()=>void;onCancel:()=>void}){
 const t=(a:string,e:string)=>tx(locale,a,e),[discard,setDiscard]=useState(false);
 const edit=(part:Partial<PromotionRule>)=>onChange({...draft,...part});
 const money=(value:string)=>Math.round(Number(value)*100);
 const utc=(value:string)=>value?new Date(value+'Z').toISOString():null;
 return <form className="rounded-2xl border bg-white p-4 sm:p-6 space-y-4" onSubmit={e=>{e.preventDefault();onSave()}}>
 <div><h3 className="font-serif text-xl">{t('مسودة عرض أو كوبون','Offer or coupon draft')}</h3><p className="text-sm text-[#655B6B]">{t('لن يؤثر حفظ المسودة على الأسعار حتى يعتمدها موظف مخوّل بالتفعيل.','Saving a draft does not change prices until a user with publication permission activates it.')}</p></div>
 <fieldset disabled={busy} className="grid sm:grid-cols-2 gap-3 min-w-0">
 {(['ar','en'] as const).map(lang=><label key={lang} dir={lang==='ar'?'rtl':'ltr'} className="text-sm">{lang==='ar'?'اسم العرض بالعربية':'Offer name in English'}<input className={field} required maxLength={120} value={draft.name[lang]} onChange={e=>edit({name:{...draft.name,[lang]:e.target.value}})}/></label>)}
 <label className="text-sm">{t('كود الكوبون (اختياري)','Coupon code (optional)')}<input className={field} dir="ltr" maxLength={40} pattern="[A-Z0-9][A-Z0-9_\\-]{1,39}" value={draft.code??''} onChange={e=>edit({code:e.target.value.toUpperCase()||null})}/></label>
 <label className="text-sm">{t('نوع الخصم','Discount type')}<select className={field} value={draft.mode} onChange={e=>edit({mode:e.target.value as PromotionRule['mode'],value:e.target.value==='percent'?10:1000})}><option value="percent">{t('نسبة مئوية','Percentage')}</option><option value="fixed">EGP</option></select></label>
 <label className="text-sm">{t('قيمة الخصم','Discount value')}<input type="number" className={field} required min={draft.mode==='percent'?1:0.01} max={draft.mode==='percent'?100:1000000} step={draft.mode==='percent'?1:0.01} value={draft.mode==='percent'?draft.value:draft.value/100} onChange={e=>edit({value:draft.mode==='percent'?Number(e.target.value):money(e.target.value)})}/></label>
 <label className="text-sm">{t('نطاق الخصم','Discount scope')}<select className={field} value={draft.scope} onChange={e=>edit({scope:e.target.value as PromotionRule['scope'],targets:[]})}><option value="cart">{t('السلة','Cart')}</option><option value="category">{t('التصنيفات','Collections')}</option><option value="product">{t('المنتجات','Products')}</option></select></label>
 <label className="text-sm">{t('الحد الأدنى للسلة EGP','Minimum cart EGP')}<input type="number" min="0" step=".01" className={field} value={draft.minSubtotal/100} onChange={e=>edit({minSubtotal:money(e.target.value)})}/></label>
 <label className="text-sm">{t('أقصى خصم EGP (اختياري)','Maximum discount EGP (optional)')}<input type="number" min="0" step=".01" className={field} value={draft.maxDiscount===null?'':draft.maxDiscount/100} onChange={e=>edit({maxDiscount:e.target.value===''?null:money(e.target.value)})}/></label>
 <label className="text-sm">{t('عدد الاستخدامات (اختياري)','Usage limit (optional)')}<input type="number" min="1" max="1000000" step="1" className={field} value={draft.maxUses??''} onChange={e=>edit({maxUses:e.target.value===''?null:Number(e.target.value)})}/></label>
 <label className="text-sm">{t('البداية UTC','Starts UTC')}<input type="datetime-local" className={field} value={draft.startsAt?.slice(0,16)??''} onChange={e=>edit({startsAt:utc(e.target.value)})}/></label>
 <label className="text-sm">{t('النهاية UTC','Ends UTC')}<input type="datetime-local" className={field} value={draft.endsAt?.slice(0,16)??''} onChange={e=>edit({endsAt:utc(e.target.value)})}/></label>
 </fieldset>
 {draft.scope!=='cart'&&<fieldset disabled={busy} className="rounded-xl border p-3 max-h-64 overflow-auto min-w-0"><legend className="text-sm">{t('العناصر المستهدفة المنشورة','Published eligible targets')}</legend>{targets[draft.scope].map(p=><label key={p.id} className="flex items-center gap-2 py-2 text-sm break-words"><input type="checkbox" checked={draft.targets.includes(p.id)} onChange={e=>edit({targets:e.target.checked?[...draft.targets,p.id]:draft.targets.filter(id=>id!==p.id)})}/>{p.name[locale]}</label>)}{!targets[draft.scope].length&&<p className="text-sm">{t('لا توجد عناصر منشورة','No published targets')}</p>}</fieldset>}
 {discard&&<div className="rounded-xl border p-3 bg-[#F7F2E9] space-y-2"><p>{t('تجاهل التغييرات؟','Discard unsaved changes?')}</p><button type="button" className={btn} onClick={onCancel}>{t('تجاهل','Discard changes')}</button><button type="button" className="px-3 min-h-11" onClick={()=>setDiscard(false)}>{t('متابعة التحرير','Keep editing')}</button></div>}
 <div className="sticky bottom-0 bg-white border-t py-3 flex flex-wrap gap-2"><button type="submit" className={btn} disabled={busy||(draft.scope!=='cart'&&!draft.targets.length)}>{busy?t('جارٍ الحفظ…','Saving…'):t('حفظ المسودة','Save draft')}</button><button type="button" className="border rounded-xl px-4 min-h-11" disabled={busy} onClick={()=>setDiscard(true)}>{t('إلغاء','Cancel')}</button></div></form>;
}
