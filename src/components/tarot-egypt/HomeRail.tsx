'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {ChevronLeft,ChevronRight} from 'lucide-react';
import type {Lang} from '@/lib/tarot-egypt/content';
export function HomeRail({locale,label,kind='products',children}:{locale:Lang;label:string;kind?:'products'|'collections';children:ReactNode}){
 const ref=useRef<HTMLDivElement>(null),[edges,setEdges]=useState({start:true,end:true}),ar=locale==='ar';
 const measure=()=>{const el=ref.current;if(!el)return;const max=Math.max(0,el.scrollWidth-el.clientWidth),pos=Math.min(max,Math.abs(el.scrollLeft));setEdges(old=>{const next={start:pos<2,end:max-pos<2};return old.start===next.start&&old.end===next.end?old:next});};
 useEffect(()=>{const el=ref.current;if(!el)return;measure();const observer=new ResizeObserver(measure);observer.observe(el);return()=>observer.disconnect()},[children]);
 const move=(direction:number)=>{const el=ref.current;if(!el)return;el.scrollBy({left:direction*(ar?-1:1)*Math.max(120,el.clientWidth*.82),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});};
 const Prev=ar?ChevronRight:ChevronLeft,Next=ar?ChevronLeft:ChevronRight;
 return <div className="min-w-0" data-testid={'home-rail-'+kind}>
 {!(edges.start&&edges.end)&&<div className="flex justify-end items-center gap-3 mb-2"><p className="sr-only">{ar?'السحب أو استخدام الأسهم لاستكشاف المزيد':'Swipe or use the arrows to explore'}</p><div className="flex gap-2"><button type="button" aria-label={ar?'السابق':'Previous items'} disabled={edges.start} onClick={()=>move(-1)} className="size-11 rounded-xl border border-[#D8CCB9] bg-white grid place-items-center disabled:opacity-40"><Prev size={18}/></button><button type="button" aria-label={ar?'التالي':'Next items'} disabled={edges.end} onClick={()=>move(1)} className="size-11 rounded-xl border border-[#D8CCB9] bg-white grid place-items-center disabled:opacity-40"><Next size={18}/></button></div></div>}
 <div ref={ref} role="region" aria-label={label} tabIndex={0} onScroll={measure} className={'home-merchandising-rail home-merchandising-'+kind}>{children}</div></div>;
}
