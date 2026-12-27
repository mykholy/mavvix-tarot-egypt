'use client';
import {AdminRegisterHeading,AdminRegisterTable} from './AdminRegisterLayout';
import {useState,type ReactNode} from 'react';
import {Plus,Search} from 'lucide-react';
import type {Lang} from '@/lib/tarot-egypt/content';
import {tx,btn,field} from './LiveShared';
import {AdminEmptyState} from './AdminFeedback';
import {AdminPagination} from './AdminPagination';
type RecordItem={id:string;title:string;subtitle?:string;status?:string;searchText?:string};
type Props={locale:Lang;title:string;records:RecordItem[];onAdd?:()=>void;onEdit:(id:string)=>void;renderActions?:(id:string)=>ReactNode;disabled?:boolean;readOnly?:boolean};
export function AdminRecordRegister({locale,title,records,onAdd,onEdit,renderActions,disabled,readOnly=false}:Props){
 const t=(a:string,e:string)=>tx(locale,a,e),[query,setQuery]=useState(''),[page,setPage]=useState(1),[size,setSize]=useState(12);
 const needle=query.trim().toLowerCase(),filtered=records.filter(r=>[r.id,r.title,r.subtitle??'',r.searchText??''].some(v=>v.toLowerCase().includes(needle)));
 const pages=Math.max(1,Math.ceil(filtered.length/size)),current=Math.min(page,pages);
 return <section className="rounded-2xl border border-[#D8CCB9] bg-white p-4 sm:p-5 space-y-4 min-w-0"><AdminRegisterHeading title={title} actions={onAdd&&<button type="button" className={btn} disabled={disabled} onClick={onAdd}><Plus size={17}/>{t('إضافة','Add')}</button>}/><label className="block text-sm">{t('بحث السجلات','Search records')}<span className="relative block"><Search size={16} className="absolute start-3 top-4 text-[#655B6B]" aria-hidden="true"/><input className={field+' ps-9'} value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}}/></span></label><p role="status" className="text-sm text-[#655B6B]">{filtered.length} {t('سجل','records')}</p>{filtered.length?<div className="rounded-xl border border-[#D8CCB9] overflow-hidden"><AdminRegisterTable caption={title} columns={[t('الاسم','Name'),t('الحالة','Status'),t('الإجراءات','Actions')]}>{filtered.slice((current-1)*size,current*size).map(r=><tr key={r.id} className="block md:table-row"><td className="block md:table-cell p-3 align-top"><strong className="break-words">{r.title}</strong>{r.subtitle&&<p className="text-xs text-[#655B6B] break-words">{r.subtitle}</p>}</td><td className="block md:table-cell p-3 align-top text-sm">{r.status??'—'}</td><td className="block md:table-cell p-3 align-top"><div className="flex flex-wrap gap-2"><button type="button" aria-label={(readOnly?t('عرض ','View '):t('تعديل ','Edit '))+r.title} className="border rounded-xl min-h-11 px-3 text-sm" disabled={disabled} onClick={()=>onEdit(r.id)}>{readOnly?t('عرض','View'):t('تعديل','Edit')}</button>{renderActions?.(r.id)}</div></td></tr>)}</AdminRegisterTable></div>:<AdminEmptyState title={t('لا توجد سجلات مطابقة','No matching records')} description={t('غيّري البحث لعرض السجلات المتاحة.','Change your search to view available records.')}/>}<AdminPagination locale={locale} page={current} total={filtered.length} size={size} onPage={setPage} onSize={v=>{setSize(v);setPage(1)}}/></section>;
}
