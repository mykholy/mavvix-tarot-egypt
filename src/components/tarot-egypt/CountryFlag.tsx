'use client';
import * as Flags from 'country-flag-icons/react/3x2';
import {Globe2} from 'lucide-react';
export function CountryFlag({code}:{code:string}){
 const Flag=Flags[code as keyof typeof Flags];
 return <span aria-hidden="true" data-country-flag={code} className="inline-flex w-7 h-5 shrink-0 rounded-[3px] overflow-hidden border border-black/10 items-center justify-center bg-[#F7F2E9]">{Flag?<Flag className="w-full h-full object-cover"/>:<Globe2 size={15} className="text-[#655B6B]"/>}</span>;
}
