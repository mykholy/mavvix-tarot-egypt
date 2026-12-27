'use client';
import {Trash2} from 'lucide-react';
import type {Lang} from '@/lib/tarot-egypt/content';
import type {LiveService} from '@/lib/tarot-egypt/live-model';
import {actorCanCapability,type AdminActor} from '@/lib/tarot-egypt/staff-model';
import {AdminRecordRegister} from './AdminRecordRegister';
import {LocalField} from './LocalField';
import {CatalogImageField} from './CatalogImageField';
import {AdminFieldError,useAdminField} from './AdminValidation';
import {cash,field,Picture,tx} from './LiveShared';
const panel='admin-panel rounded-2xl border border-[#D8CCB9] bg-white p-4 sm:p-6 space-y-4';
function NumberField({label,value,onChange,path,min,max,step}:{label:string;value:string;onChange:(v:string)=>void;path:(string|number)[];min:number;max?:number;step?:string}){const v=useAdminField(path);return <label className="text-sm font-medium block">{label}<input type="number" min={min} max={max} step={step} value={value} aria-invalid={!!v.error} aria-describedby={v.error?v.id:undefined} onChange={e=>{v.clear();onChange(e.target.value)}} className={field+(v.error?' border-red-700':'')}/><AdminFieldError error={v.error} id={v.id}/></label>;}
type Props={locale:Lang;services:LiveService[];editing:string|null;onEdit:(id:string|null)=>void;onAdd:()=>void;onChange:(id:string,part:Partial<LiveService>)=>void;onRemove:(id:string)=>void;actor?:AdminActor;newIds?:ReadonlySet<string>;mediaEnabled?:boolean;busy?:boolean};
export function ServiceEditor({locale,services,editing,onEdit,onAdd,onChange,onRemove,actor,newIds,mediaEnabled=true,busy=false}:Props){
 const t=(a:string,e:string)=>tx(locale,a,e),can=(p:string)=>!actor||actorCanCapability(actor,p),s=services.find(row=>row.id===editing),newDraft=!!s&&!!newIds?.has(s.id);
 const canWrite=(!actor||['serviceTextEdit','servicePriceEdit','serviceDurationEdit','serviceMediaEdit','servicePublish'].some(can));
 const canText=can('serviceTextEdit')||newDraft&&can('serviceCreate');
 const del=(id:string)=>(can('serviceDelete')||newIds?.has(id))&&<button aria-label={t('حذف','Delete')} type="button" disabled={busy} onClick={()=>onRemove(id)} data-admin-action="delete" className="admin-icon-action text-red-800"><Trash2 size={18}/></button>;
 const name=(row:LiveService)=>row.name[locale]||t('جلسة جديدة','New service');
 if(!s)return <section className="space-y-4" data-testid="service-register"><AdminRecordRegister locale={locale} title={t('الجلسات','Services')} records={services.map(row=>({id:row.id,title:name(row),subtitle:row.duration+' '+t('دقيقة','min')+' · '+(row.price===null?'—':cash(locale,row.price)),status:row.visible?t('متاح للحجز','Bookable'):t('مخفي','Hidden'),searchText:row.name.ar+' '+row.name.en}))} disabled={busy} readOnly={!canWrite} onAdd={can('serviceCreate')?onAdd:undefined} onEdit={id=>{onEdit(id);window.scrollTo({top:0,behavior:'instant'})}} renderActions={del}/></section>;
 const path=(key:string)=>['config','services',services.findIndex(row=>row.id===s.id),key];
 return <section className="space-y-4" data-testid="service-editor"><button type="button" disabled={busy} className="border bg-white rounded-xl min-h-11 px-4" onClick={()=>onEdit(null)}>{t('العودة إلى الجلسات','Back to services')}</button><article className={panel}><header className="flex flex-wrap justify-between items-center gap-2"><h2 className="font-serif text-xl">{name(s)}</h2>{del(s.id)}</header><fieldset disabled={busy} className="space-y-4">
 {canText?<><LocalField locale={locale} label={t('الاسم','Name')} value={s.name} path={path('name')} onChange={name=>onChange(s.id,{name})}/><LocalField locale={locale} long label={t('الوصف','Description')} value={s.description} path={path('description')} onChange={description=>onChange(s.id,{description})}/></>:<div className="space-y-1"><p className="text-sm font-medium">{t('الوصف','Description')}</p><p className="whitespace-pre-line break-words">{s.description[locale]}</p></div>}
 {can('serviceMediaEdit')&&mediaEnabled?<CatalogImageField actor={actor} locale={locale} value={s.image} onChange={image=>onChange(s.id,{image})}/>:s.image&&<Picture id={s.image} alt="" className="w-24 h-24 rounded-xl shrink-0" sizes="96px"/>}
 <div className="grid sm:grid-cols-2 gap-3">{can('servicePriceEdit')?<NumberField label={t('السعر بالجنيه','Price EGP')} min={0} step=".01" value={s.price===null?'':String(s.price/100)} onChange={v=>onChange(s.id,{price:v.trim()===''?null:Math.round(Number(v)*100)})} path={path('price')}/>:<p>{t('السعر بالجنيه','Price EGP')}: {s.price===null?'—':cash(locale,s.price)}</p>}
 {can('serviceDurationEdit')?<NumberField label={t('المدة بالدقائق','Duration minutes')} min={15} max={240} value={String(s.duration)} onChange={v=>onChange(s.id,{duration:Number(v)})} path={path('duration')}/>:<p>{t('المدة بالدقائق','Duration minutes')}: {s.duration}</p>}</div>
 {can('servicePublish')?<label className="admin-toggle inline-flex gap-3 items-center text-sm font-medium"><input data-admin-switch type="checkbox" checked={s.visible} onChange={e=>onChange(s.id,{visible:e.target.checked})}/>{t('إتاحة الحجز','Enable booking')}</label>:<p>{s.visible?t('متاح للحجز','Bookable'):t('مخفي','Hidden')}</p>}
 </fieldset></article></section>;
}
