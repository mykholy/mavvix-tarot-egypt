'use client';
import {Eye,EyeOff} from 'lucide-react';
import type {Lang} from '@/lib/tarot-egypt/content';
import type {AdminActor} from '@/lib/tarot-egypt/staff-model';
import {tabEnabled,type FeatureFlags} from '@/lib/tarot-egypt/feature-policy';
import {staffSectionAccess,staffSections,type StaffSection} from '@/lib/tarot-egypt/admin-section-policy';
import {adminTabs} from './AdminShell';
import {tx} from './LiveShared';

export function RoleVisibilityPreview({locale,actor,features}:{locale:Lang;actor:AdminActor;features:FeatureFlags}){
 const t=(a:string,e:string)=>tx(locale,a,e),access=staffSectionAccess(actor,features);
 const sections=adminTabs(locale).map(([id,,name])=>{
  const key=id==='sections'?'homepage':id;
  const combined=id==='settings'&&access.settings;
  const supported=staffSections.some(section=>section===key);
  const enabled=id==='settings'?(features.settings||features.brand||features.shipping):tabEnabled(features,id);
  return {id,name,visible:access[key as StaffSection]===true,supported,enabled:enabled||combined};
 });
 const visible=sections.filter(s=>s.visible),hidden=sections.filter(s=>s.supported&&s.enabled&&!s.visible);
 const disabled=sections.filter(s=>s.supported&&!s.enabled&&!s.visible);
 const ownerOnly=sections.filter(s=>!s.supported&&!s.visible);
 const grouped=new Set(['brand','shipping']);
 const standalone=ownerOnly.filter(s=>!grouped.has(s.id)&&s.id!=='slides');
 return <section data-testid="role-visibility-preview" className="rounded-xl border border-[#D8CCB9] bg-white p-4 space-y-3 min-w-0">
  <h3 className="font-semibold">{t('معاينة قائمة المشرف','Staff menu preview')}</h3>
  <p className="text-xs text-[#655B6B]">{t('كل الأقسام المعروفة تظهر هنا. اختر صلاحيات الوصول أدناه؛ تعطيل ميزة عامة مستقل عن الدور.','All registered sections are listed here. Choose access below; global feature settings are separate from roles.')}</p>
  <div className="grid sm:grid-cols-2 gap-3">
   <div><h4 className="flex gap-2 items-center text-sm font-semibold text-emerald-800"><Eye size={16}/>{t('أقسام تظهر','Visible sections')} ({visible.length})</h4><ul className="flex flex-wrap gap-1 mt-2">{visible.map(s=><li key={s.id} data-section={s.id} className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-1 text-xs">{s.name}</li>)}</ul>{!visible.length&&<p className="text-xs mt-2">{t('لن تظهر أي أقسام إدارية.','No management sections will appear.')}</p>}</div>
   <div><h4 className="flex gap-2 items-center text-sm font-semibold text-[#655B6B]"><EyeOff size={16}/>{t('غير مختارة للدور','Not selected for this role')} ({hidden.length})</h4><ul className="flex flex-wrap gap-1 mt-2">{hidden.map(s=><li key={s.id} className="rounded-md bg-[#F7F2E9] px-2 py-1 text-xs">{s.name}</li>)}</ul></div>
  </div>
  {disabled.length>0&&<div><h4 className="text-sm font-semibold text-amber-900">{t('ميزات معطلة على مستوى الموقع','Globally disabled features')} ({disabled.length})</h4><ul className="flex flex-wrap gap-1 mt-2">{disabled.map(s=><li key={s.id} className="rounded-md bg-amber-50 border border-amber-200 px-2 py-1 text-xs">{s.name}</li>)}</ul></div>}
  <div className="rounded-lg border bg-[#F7F2E9] p-3 space-y-2">
   <h4 className="text-sm font-semibold">{t('أقسام تظهر ضمن شاشة أخرى للمشرف','Sections grouped in another staff screen')}</h4>
   <p className="text-xs">{t('الهوية والشحن ضمن الإعدادات والتواصل؛ السلايدر ضمن أقسام الموقع. اختر صلاحيات كل مجموعة من مصفوفة الصلاحيات.','Brand and shipping are grouped under Settings & contact; slider is grouped under Sections. Choose their individual capabilities in the matrix.')}</p>
  </div>
  <div><h4 className="text-sm font-semibold">{t('أقسام المالك غير القابلة للتفويض حالياً','Owner sections not yet delegable')} ({standalone.length})</h4><p className="text-xs text-[#655B6B] mt-1">{t('هذه الشاشات لا تملك واجهة مشرف وصلاحيات مستقلة مكتملة بعد؛ اختيار الدور لا يمنح الوصول إليها.','These screens do not yet have complete staff interfaces and scoped authorization; configuring a role cannot grant access.')}</p><ul className="flex flex-wrap gap-1 mt-2">{standalone.map(s=><li key={s.id} className="rounded-md bg-[#F4F1F7] border px-2 py-1 text-xs">{s.name}{!s.enabled?' · '+t('معطل','Disabled'):''}</li>)}</ul></div>
 </section>;
}
