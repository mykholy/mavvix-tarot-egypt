'use client';
import {useState,useEffect} from 'react';
import {callingCodes,countryCodes,countryName} from '@/lib/tarot-egypt/checkout-countries.mjs';
import type {Lang} from '@/lib/tarot-egypt/content';
import {field,tx} from './LiveShared';
export function CountrySelect({locale,name,value,onChange,allowed,codes=false,label}:{locale:Lang;name:string;value:string;onChange:(v:string)=>void;allowed?:string[];codes?:boolean;label:string}){
 const [search,setSearch]=useState(''),[mounted,setMounted]=useState(false),t=(a:string,b:string)=>tx(locale,a,b),items=(mounted?(allowed??countryCodes):[value]).map(code=>({code,label:mounted?countryName(code,locale):code,english:mounted?countryName(code,'en'):code,prefix:callingCodes[code]})).sort((a,b)=>a.label.localeCompare(b.label,locale));
 useEffect(()=>{setMounted(true)},[]);
 const q=search.trim().toLowerCase(),filtered=items.filter(x=>!q||x.code===value||[x.label,x.english,x.code,'+'+x.prefix].some(s=>s.toLowerCase().includes(q)));
 return <div className="min-w-0 space-y-1"><label className="block text-sm font-medium">{t('بحث','Search')} · {label}<input type="search" value={search} onChange={e=>setSearch(e.target.value)} className={field} placeholder={t('اسم الدولة أو المفتاح','Country or calling code')}/></label><label className="block text-sm font-medium">{label}<select name={name} value={value} onChange={e=>{onChange(e.target.value);setSearch('')}} className={field} required>{filtered.map(x=><option key={x.code} value={x.code}>{x.label}{codes?' (+'+x.prefix+')':''}</option>)}</select></label>{q&&filtered.length===1&&filtered[0].code===value&&!items.some(x=>[x.label,x.english,x.code,'+'+x.prefix].some(s=>s.toLowerCase().includes(q)))&&<p className="text-xs text-[#655B6B]">{t('لا توجد نتائج أخرى','No other matches')}</p>}</div>;
}
