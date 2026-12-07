import type {ReactNode} from 'react';
export type BrandIconName='crystal'|'bracelet'|'lotus'|'incense'|'oil'|'gift'|'moon'|'cards'|'pendulum'|'runes'|'letters'|'numbers'|'sun'|'eye';
const shapes:Record<BrandIconName,ReactNode>={
 crystal:<><path d="m24 5 13 12 3 17-16 10L8 34l3-17Z"/><path d="m24 5 7 15 9 14-16-5-16 5 9-14 7-15Zm0 24v15m-7-24h14"/></>,
 bracelet:<><circle cx="24" cy="24" r="17" strokeDasharray="1 4"/>{Array.from({length:12},(_,i)=><circle key={i} cx={24+16*Math.cos(i*Math.PI/6)} cy={24+16*Math.sin(i*Math.PI/6)} r="3"/>)}<path d="m24 16 7 8-7 8-7-8Z"/></>,
 lotus:<><path d="M24 38C8 38 5 23 5 17c8 1 15 6 19 21Zm0 0c16 0 19-15 19-21-8 1-15 6-19 21Z"/><path d="M24 38C12 27 13 14 24 7c11 7 12 20 0 31ZM10 42h28"/></>,
 incense:<><path d="M8 31h32l-5 11H13Z M12 35h24M17 31c-9-9 13-10 5-19-3-4 1-7 2-8M29 31c8-7-7-11-2-18 2-3 2-6 1-9"/></>,
 oil:<><path d="M18 5h12v8H18Zm1 8h10l7 10v17a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V23Zm-7 14h24M12 37h24"/><path d="M24 28c-9 9 9 9 0 0Z"/></>,
 gift:<><path d="M8 20h32v23H8ZM5 15h38v7H5ZM24 15v28"/><path d="M24 15c-19 1-16-15-7-9l7 9Zm0 0c19 1 16-15 7-9l-7 9Z"/></>,
 moon:<><path d="M34 6A19 19 0 1 0 42 33 17 17 0 0 1 34 6Z"/><path d="M37 8v12m-6-6h12M10 5v6M7 8h6"/></>,
 cards:<><rect x="8" y="8" width="23" height="34" rx="3" transform="rotate(-12 19 25)"/><rect x="19" y="5" width="23" height="34" rx="3" fill="currentColor" fillOpacity=".05"/><path d="m30 13 7 9-7 9-7-9Z M30 18v8m-4-4h8"/></>,
 pendulum:<><path d="M24 5v17m-10 9 10-10 10 10-10 12Z"/><circle cx="24" cy="5" r="2"/><path d="M24 22v21M14 31h20M7 42c3-4 5-5 9-6m16 0c4 1 6 2 9 6"/></>,
 runes:<><path d="m12 6 17 2 10 12-3 19-17 5-12-13Z M18 34V13l13 8-13 7 12 6"/></>,
 letters:<><path d="M7 36 19 9l12 27M12 26h14M32 13h9m-4-4v27M32 36h10"/><path d="M6 41h36"/></>,
 numbers:<><circle cx="24" cy="24" r="19"/><path d="M14 15v18m-3-16 3-2m12 0v18m-3-16 3-2M33 19h4m-2-2v4m-2 8h4m-2-2v4"/></>,
 sun:<><circle cx="24" cy="24" r="10"/>{Array.from({length:8},(_,i)=><path key={i} d="M24 4v7" transform={'rotate('+i*45+' 24 24)'}/>)}<path d="m24 17 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/></>,
 eye:<><path d="M3 24s9-12 21-12 21 12 21 12-9 12-21 12S3 24 3 24Z"/><circle cx="24" cy="24" r="7"/><path d="M24 5v4m-13-2 3 4m23-4-3 4M24 39v4"/></>
};
export function BrandIcon({name,className='w-10 h-10'}:{name:BrandIconName;className?:string}){return <svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" className={className}>{shapes[name]}</svg>;}
