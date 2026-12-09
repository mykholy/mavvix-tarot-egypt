'use client';
import {Suspense,useEffect,useState} from 'react';
import {usePathname,useSearchParams} from 'next/navigation';
import {ShieldCheck} from 'lucide-react';
import type {Lang} from '@/lib/tarot-egypt/content';
import {parseCampaign,type Attribution} from '@/lib/tarot-egypt/attribution-model';
import {acceptAttribution,attributionExpiresAt,forgetAttribution,readAttribution,sameCampaign} from '@/lib/tarot-egypt/attribution-client';
import {tx} from './LiveShared';
function Consent({locale}:{locale:Lang}){
 const t=(a:string,e:string)=>tx(locale,a,e),pathname=usePathname(),query=useSearchParams().toString();
 const [pending,setPending]=useState<Attribution>(),[active,setActive]=useState<Attribution>(),[error,setError]=useState(false);
 useEffect(()=>{const incoming=parseCampaign(new URLSearchParams(query)),stored=readAttribution();setActive(stored);setPending(incoming&&!sameCampaign(incoming,stored)?incoming:undefined);setError(false)},[pathname,query]);
 useEffect(()=>{if(!active)return;const timer=window.setTimeout(()=>{setActive(readAttribution())},Math.max(0,attributionExpiresAt()-Date.now()+10));return()=>window.clearTimeout(timer)},[active]);
 if(!pending&&!active)return null;
 return <section aria-label={t('خصوصية الحملة','Campaign privacy')} className="border-b border-[#D8CCB9] bg-[#F7F2E9]"><div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3"><div className="flex items-start gap-2 min-w-0 flex-1"><ShieldCheck size={20} className="shrink-0 text-[#806335]"/><div className="min-w-0"><p className="text-sm font-semibold">{pending?t('هل تسمحين بقياس مصدر الحملة؟','Allow campaign measurement?'):t('قياس الحملة مسموح لهذه الجلسة','Campaign measurement allowed for this session')}</p>{pending&&<p className="text-xs text-[#655B6B] mt-1">{t('نحفظ رمز الحملة في هذا التبويب لمدة 30 دقيقة، ونربطه بطلبك أو حجزك فقط عند إرساله. اختياري، دون إرسال لمنصات خارجية.','We keep campaign codes in this tab for 30 minutes and link them only to a submitted order or booking. Optional; no external platform sharing.')}</p>}{error&&<p role="alert" className="text-xs text-red-800">{t('تعذر حفظ الاختيار.','Could not save your choice.')}</p>}</div></div><div className="flex flex-wrap gap-2">{pending?<><button type="button" className="rounded-xl min-h-11 px-4 bg-[#160F24] text-white text-sm" onClick={()=>{if(acceptAttribution(pending)){setActive(pending);setPending(undefined)}else setError(true)}}>{t('السماح بالقياس','Allow measurement')}</button><button type="button" className="rounded-xl min-h-11 px-4 border border-[#D8CCB9] bg-white text-sm" onClick={()=>{forgetAttribution();setPending(undefined);setActive(undefined)}}>{t('لا شكراً','No thanks')}</button></>:<button type="button" className="rounded-xl min-h-11 px-4 border bg-white text-sm" onClick={()=>{forgetAttribution();setActive(undefined)}}>{t('إيقاف القياس','Stop measurement')}</button>}</div></div></section>
}
export function CampaignConsent({locale}:{locale:Lang}){return <Suspense fallback={null}><Consent locale={locale}/></Suspense>}
