'use client';
import {useId,useRef,useState,type CSSProperties} from 'react';
import {Eye,X,Heart,ShoppingBag} from 'lucide-react';
import type {Campaign} from '@/lib/tarot-egypt/campaign-model';
import type {Lang} from '@/lib/tarot-egypt/content';
import type {CampaignPreviewConfig,CampaignPreviewProduct} from '@/lib/tarot-egypt/scoped-campaign-model';
import {storeTheme} from '@/lib/tarot-egypt/store-theme';
import {CampaignPage} from './CampaignPage';
import {Picture,btn,cash,tx} from './LiveShared';

export function CampaignPreview({campaign,config,locale}:{campaign:Campaign;config:CampaignPreviewConfig;locale:Lang}){
 const dialog=useRef<HTMLDialogElement>(null), trigger=useRef<HTMLButtonElement>(null), titleId=useId(), descriptionId=useId();
 const [open,setOpen]=useState(false),[language,setLanguage]=useState<Lang>(locale);
 const t=(a:string,e:string)=>tx(locale,a,e),copy=(a:string,e:string)=>tx(language,a,e);
 const close=()=>dialog.current?.close();
 const product=(p:CampaignPreviewProduct)=><article key={p.id} className="relative min-w-0 border border-[#D8CCB9] bg-white overflow-hidden rounded-t-[42px]"><span aria-hidden="true" className="absolute z-10 top-3 end-3 rounded-full bg-white/90 w-10 h-10 grid place-items-center text-[#53152D]"><Heart size={19}/></span><Picture id={p.image} alt={p.name[language]} className="aspect-[4/5]"/><div className="p-4"><p className="font-serif text-lg leading-snug break-words">{p.name[language]}</p><p className="mt-2 font-semibold">{p.variations&&copy('من ','From ')}{cash(language,p.price??0)}</p>{p.requestOnly&&<p className="text-xs text-[#655B6B] mt-1">{copy('التوفر يؤكد عند الطلب','Availability confirmed on request')}</p>}{p.illustrativeImage&&<p className="text-xs text-[#655B6B] mt-1">{copy('تصوير توضيحي للتصميم','Illustrative design imagery')}</p>}<span className={btn+' w-full mt-3 text-center'}>{!p.variations&&<ShoppingBag size={16}/>}{p.variations?copy('اختاري المواصفات','Choose options'):p.requestOnly?copy('اطلبي القطعة','Request item'):p.stock?copy('أضيفي للسلة','Add to bag'):copy('غير متوفر','Out of stock')}</span></div></article>;
 return <><button ref={trigger} type="button" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#160F24] text-white px-4 py-2 text-sm font-semibold" onClick={()=>{setLanguage(locale);setOpen(true);dialog.current?.showModal()}}><Eye size={17}/>{t('معاينة المسودة','Preview draft')}</button>
 <dialog ref={dialog} aria-labelledby={titleId} aria-describedby={descriptionId} onClose={()=>{setOpen(false);trigger.current?.focus()}} className="fixed inset-0 m-0 h-[100dvh] max-h-none w-full max-w-none overflow-y-auto bg-[#F7F2E9] text-[#241D2C] p-0 backdrop:bg-black/60">
 {open&&<><header dir={locale==='ar'?'rtl':'ltr'} className="sticky top-0 z-30 border-b border-[#D8CCB9] bg-white px-4 py-3 sm:px-8 shadow-sm"><div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><p className="text-[10px] tracking-widest text-[#806335] uppercase">Campaign Studio</p><h2 id={titleId} className="font-serif text-xl">{t('معاينة الحملة','Campaign preview')}</h2><p id={descriptionId} className="text-xs text-[#655B6B] mt-1">{t('مسودة خاصة • لا حفظ أو نشر • الأزرار للعرض فقط','Private draft • No saving or publishing • Visual-only actions')}</p></div><div className="flex flex-wrap items-center gap-2"><div role="group" aria-label={t('لغة المعاينة','Preview language')} className="flex rounded-xl border border-[#D8CCB9] p-1 gap-1">{(['ar','en'] as const).map(l=><button type="button" key={l} lang={l} aria-pressed={language===l} onClick={()=>setLanguage(l)} className={'min-h-10 rounded-lg px-3 text-sm '+(language===l?'bg-[#160F24] text-white':'text-[#241D2C]')}>{l==='ar'?'العربية':'English'}</button>)}</div><button type="button" onClick={close} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#D8CCB9] px-3 text-sm"><X size={18}/>{t('إغلاق','Close')}</button></div></div></header>
 <div data-testid="campaign-preview-body" lang={language} dir={language==='ar'?'rtl':'ltr'} style={{...storeTheme(config),background:config.surface} as CSSProperties}><CampaignPage campaign={campaign} config={config} locale={language} base={'/'+language+'/tarot-egypt'} renderProduct={product} preview/></div></>}
 </dialog></>;
}
