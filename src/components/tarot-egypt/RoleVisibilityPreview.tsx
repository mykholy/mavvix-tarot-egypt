'use client';
import {Eye,EyeOff} from 'lucide-react';
import type {Lang} from '@/lib/tarot-egypt/content';
import type {AdminActor} from '@/lib/tarot-egypt/staff-model';
import type {FeatureFlags} from '@/lib/tarot-egypt/feature-policy';
import {staffSectionAccess,type StaffSection} from '@/lib/tarot-egypt/admin-section-policy';
import {adminTabs} from './AdminShell';
import {tx} from './LiveShared';

export function RoleVisibilityPreview({locale,actor,features}:{locale:Lang;actor:AdminActor;features:FeatureFlags}){
 const t=(a:string,e:string)=>tx(locale,a,e),access=staffSectionAccess(actor,features);
 const sections=adminTabs(locale).map(([id,,name])=>({id,name,visible:access[(id==='sections'?'homepage':id) as StaffSection]===true}));
 const visible=sections.filter(s=>s.visible),hidden=sections.filter(s=>!s.visible);
 return <section data-testid="role-visibility-preview" className="rounded-xl border border-[#D8CCB9] bg-white p-4 space-y-3 min-w-0">
  <h3 className="font-semibold">{t('معاينة قائمة المشرف','Staff menu preview')}</h3>
  <p className="text-xs text-[#655B6B]">{t('طبقاً للصلاحيات وإعدادات الأقسام الحالية؛ إجراءات كل قسم تخضع لصلاحياتها المنفصلة.','Based on current capabilities and feature settings; actions within each section have separate permissions.')}</p>
  <div className="grid sm:grid-cols-2 gap-3">
   <div><h4 className="flex gap-2 items-center text-sm font-semibold text-emerald-800"><Eye size={16}/>{t('أقسام تظهر','Visible sections')} ({visible.length})</h4><ul className="flex flex-wrap gap-1 mt-2">{visible.map(s=><li key={s.id} data-section={s.id} className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-1 text-xs">{s.name}</li>)}</ul>{!visible.length&&<p className="text-xs mt-2">{t('لن تظهر أي أقسام إدارية.','No management sections will appear.')}</p>}</div>
   <div><h4 className="flex gap-2 items-center text-sm font-semibold text-[#655B6B]"><EyeOff size={16}/>{t('أقسام مخفية','Hidden sections')} ({hidden.length})</h4><ul className="flex flex-wrap gap-1 mt-2">{hidden.map(s=><li key={s.id} className="rounded-md bg-[#F7F2E9] px-2 py-1 text-xs">{s.name}</li>)}</ul></div>
  </div>
 </section>;
}
