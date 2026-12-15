'use client';
import type {Lang} from '@/lib/tarot-egypt/content';
import {isCustomCtaUrl} from '@/lib/tarot-egypt/cta-url';
import {field,tx} from './LiveShared';
export function CustomCtaUrlField({locale,value,onChange,disabled=false}:{locale:Lang;value?:string;onChange:(value:string|undefined)=>void;disabled?:boolean}){
 const t=(a:string,e:string)=>tx(locale,a,e),invalid=!!value&&!isCustomCtaUrl(value);
 return <div className="rounded-xl border border-[#DAD3E2] bg-[#FAF8FC] p-3 space-y-2"><label className="block text-sm font-medium">{t('رابط مخصص (اختياري)','Custom URL (optional)')}<input type="url" dir="ltr" inputMode="url" autoComplete="off" maxLength={2048} disabled={disabled} className={field} value={value??''} placeholder="https://example.com/page" aria-invalid={invalid} onChange={e=>onChange(e.target.value||undefined)}/></label><p className={'text-xs '+(invalid?'text-red-800':'text-[#655B6B]')} role={invalid?'alert':undefined}>{invalid?t('أدخلي رابط HTTPS صالحًا دون بيانات دخول.','Enter a valid HTTPS URL without credentials.'):t('اتركيه فارغًا لاستخدام الوجهة المحددة أعلاه. عند تعبئته تكون له الأولوية.','Leave blank to use the selected destination. A valid custom link overrides it.')}</p></div>;
}
