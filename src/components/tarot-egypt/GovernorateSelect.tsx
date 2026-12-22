'use client';
import {useId,useState} from 'react';
import Select,{type StylesConfig} from 'react-select';
import type {Lang} from '@/lib/tarot-egypt/content';

type Option={value:string;label:string};
const styles:StylesConfig<Option,false>={
 container:base=>({...base,minWidth:0,width:'100%'}),
 control:(base,state)=>({...base,minHeight:48,borderRadius:10,backgroundColor:'#fff',borderColor:state.isFocused?'#806335':'#D8CCB9',boxShadow:state.isFocused?'0 0 0 2px #80633533':'none',cursor:'pointer',':hover':{borderColor:'#806335'}}),
 valueContainer:base=>({...base,padding:'5px 10px'}),
 input:base=>({...base,fontSize:16,color:'#241D2C'}),
 singleValue:base=>({...base,color:'#241D2C'}),
 indicatorSeparator:()=>({display:'none'}),
 dropdownIndicator:base=>({...base,color:'#806335',padding:10}),
 menu:base=>({...base,zIndex:40,borderRadius:12,backgroundColor:'#fff',border:'1px solid #D8CCB9',boxShadow:'0 10px 30px #160F241f',overflow:'hidden'}),
 menuList:base=>({...base,padding:4}),
 option:(base,state)=>({...base,minHeight:44,padding:'10px 9px',borderRadius:7,cursor:'pointer',color:'#241D2C',backgroundColor:state.isSelected?'#F1E5CC':state.isFocused?'#F7F2E9':'#fff'}),
};
export function GovernorateSelect({locale,options,value,onChange,invalid,errorId,restricted}:{locale:Lang;options:Option[];value:string;onChange:(value:string)=>void;invalid:boolean;errorId?:string;restricted:boolean}){
 const id=useId(),[menuOpen,setMenuOpen]=useState(false),ar=locale==='ar';
 const label=ar?'المحافظة':'Governorate';
 return <div data-testid="governorate-picker" className="min-w-0"><label htmlFor={id} className="block text-sm font-medium mb-1">{label}</label>
 <Select<Option,false> instanceId={id} inputId={id} name="governorate" required aria-label={label} aria-invalid={invalid} aria-errormessage={errorId} isRtl={ar} options={options} value={options.find(o=>o.value===value)??null} onChange={o=>onChange(o?.value??'')} isClearable={false} isSearchable={false} openMenuOnFocus={false}
 onMenuOpen={()=>setMenuOpen(true)} onMenuClose={()=>setMenuOpen(false)}
 onKeyDown={event=>{if(event.key==='Escape'&&menuOpen){event.stopPropagation();}}}
 menuPlacement="auto" maxMenuHeight={220} menuShouldScrollIntoView={false} blurInputOnSelect styles={styles}
 placeholder={ar?'اختيار المحافظة':'Select governorate'} noOptionsMessage={()=>ar?'لا توجد محافظات متاحة للتوصيل حالياً':'No delivery regions are currently available'}
 formatOptionLabel={(option)=><span data-region={option.value}>{option.label}</span>}/>
 {restricted&&<p className="mt-1 text-xs text-[#655B6B]">{options.length?(ar?'تظهر المحافظات المتاحة للتوصيل حالياً فقط.':'Only currently supported delivery regions are shown.'):(ar?'التوصيل غير متاح حالياً. يُرجى التواصل مع المتجر.':'Delivery is currently unavailable. Please contact the store.')}</p>}</div>;
}
