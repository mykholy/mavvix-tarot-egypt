'use client';
import {useState,useEffect,useId,useMemo} from 'react';
import Select,{type StylesConfig} from 'react-select';
import {callingCodes,countryCodes,countryName} from '@/lib/tarot-egypt/checkout-countries.mjs';
import type {Lang} from '@/lib/tarot-egypt/content';
import {CountryFlag} from './CountryFlag';
type Option={value:string;label:string;english:string;arabic:string;prefix:string};
const normalize=(value:string)=>value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/[٠-٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))).replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).trim();
const styles:StylesConfig<Option,false>={
 container:base=>({...base,minWidth:0,width:'100%'}),
 control:(base,state)=>({...base,minHeight:48,borderRadius:10,backgroundColor:'#fff',borderColor:state.isFocused?'#806335':'#D8CCB9',boxShadow:state.isFocused?'0 0 0 2px #80633533':'none',cursor:'pointer',':hover':{borderColor:'#806335'}}),
 valueContainer:base=>({...base,padding:'5px 10px',minWidth:0,flexWrap:'nowrap'}),
 singleValue:base=>({...base,color:'#241D2C',maxWidth:'100%',margin:0}),
 input:base=>({...base,color:'#241D2C',margin:0,fontSize:16}),
 indicatorSeparator:()=>({display:'none'}),
 dropdownIndicator:base=>({...base,color:'#806335',padding:10}),
 menu:base=>({...base,zIndex:40,borderRadius:12,backgroundColor:'#fff',border:'1px solid #D8CCB9',boxShadow:'0 10px 30px #160F241f',overflow:'hidden'}),
 menuList:base=>({...base,padding:4}),
 option:(base,state)=>({...base,minHeight:44,padding:'10px 9px',borderRadius:7,cursor:'pointer',color:'#241D2C',backgroundColor:state.isSelected?'#F1E5CC':state.isFocused?'#F7F2E9':'#fff',':active':{backgroundColor:'#E8D3A0'}}),
 noOptionsMessage:base=>({...base,color:'#655B6B',fontSize:13,padding:14}),
};
export function CountrySelect({locale,name,value,onChange,allowed,codes=false,label,invalid=false}:{locale:Lang;name:string;value:string;onChange:(v:string)=>void;allowed?:string[];codes?:boolean;label:string;invalid?:boolean}){
 const id=useId(),[mounted,setMounted]=useState(false),[menuOpen,setMenuOpen]=useState(false),ar=locale==='ar';
 useEffect(()=>{setMounted(true)},[]);
 const options=useMemo<Option[]>(()=>mounted?(allowed??countryCodes).map(code=>({value:code,label:countryName(code,locale),english:countryName(code,'en'),arabic:countryName(code,'ar'),prefix:callingCodes[code]})).sort((a,b)=>a.label.localeCompare(b.label,locale)):[],[mounted,allowed,locale]);
 const selected=options.find(o=>o.value===value)??null;
 return <div className="min-w-0" data-testid={'country-picker-'+name}><label htmlFor={id} className="block text-sm font-medium mb-1">{label}</label><input type="hidden" name={name} value={value}/>{!mounted?<div className="flex min-h-12 items-center gap-2 rounded-[10px] border border-[#D8CCB9] bg-white px-3 text-sm" aria-hidden="true"><CountryFlag code={value}/><span>{value}{codes?' +'+callingCodes[value]:''}</span></div>:<Select<Option,false>
 instanceId={id} inputId={id} aria-label={label} aria-invalid={invalid} isRtl={ar} options={options} value={selected} onChange={o=>{if(o)onChange(o.value)}} isSearchable isClearable={false} openMenuOnFocus={false} onMenuOpen={()=>setMenuOpen(true)} onMenuClose={()=>setMenuOpen(false)} onKeyDown={event=>{if(event.key!=='Escape'||menuOpen)return;const dialog=event.currentTarget.closest('dialog');if(!dialog?.open)return;event.preventDefault();const requestClose=(dialog as HTMLDialogElement&{requestClose?:()=>void}).requestClose;if(requestClose)requestClose.call(dialog);else if(dialog.dispatchEvent(new Event('cancel',{cancelable:true})))dialog.close();}} blurInputOnSelect={true} menuPlacement="auto" maxMenuHeight={220} menuShouldScrollIntoView={false} styles={styles}
 placeholder={ar?'اختاري الدولة':'Select country'} noOptionsMessage={()=>ar?'لا توجد نتائج':'No matching countries'}
 screenReaderStatus={({count})=>ar?count+' دولة':count+' countries'}
 ariaLiveMessages={ar?{guidance:({context})=>context==='menu'?'استخدمي السهمين للتنقل، وEnter للاختيار، وEscape لإغلاق القائمة.':'اكتبي اسم الدولة أو مفتاح الاتصال، أو استخدمي السهم للأسفل لفتح القائمة.',onChange:({label,isDisabled})=>isDisabled?'هذا الخيار غير متاح.':label?'تم اختيار '+label:'تم تحديث الاختيار.',onFocus:({label,isSelected,isDisabled})=>[label,isSelected?'مختارة':'',isDisabled?'غير متاحة':''].filter(Boolean).join('، '),onFilter:({inputValue,resultsMessage})=>resultsMessage+(inputValue?' لنتائج البحث عن '+inputValue:'')}:undefined}
 filterOption={(candidate,query)=>{const q=normalize(query);return !q||[candidate.data.label,candidate.data.english,candidate.data.arabic,candidate.data.value,'+'+candidate.data.prefix,candidate.data.prefix].some(v=>normalize(v).includes(q));}}
 formatOptionLabel={(o,meta)=><div className="flex min-w-0 items-center gap-2 text-sm"><CountryFlag code={o.value}/><span className="min-w-0 truncate">{o.label}</span>{codes&&<span dir="ltr" className="ms-auto shrink-0 text-xs font-semibold text-[#655B6B]">+{o.prefix}</span>}{meta.context==='menu'&&o.value===value&&<span aria-hidden="true" className="shrink-0 text-[#806335]">✓</span>}</div>}
 />}</div>;
}
