'use client';
import {createContext,useContext,useState,type ReactNode} from 'react';
import type {Lang} from '@/lib/tarot-egypt/content';
const ToastHost=createContext<HTMLDivElement|null>(null);
export const useAdminToastHost=()=>useContext(ToastHost);
export function AdminToastProvider({locale,children}:{locale:Lang;children:ReactNode}){
 const [host,setHost]=useState<HTMLDivElement|null>(null);
 return <ToastHost.Provider value={host}>{children}<div ref={setHost} dir={locale==='ar'?'rtl':'ltr'} data-testid="admin-toast-region" className="pointer-events-none fixed z-40 top-20 end-3 start-3 sm:start-auto sm:w-[min(26rem,calc(100vw-2rem))] max-h-[min(50dvh,24rem)] overflow-y-auto flex flex-col gap-2 [&>*]:pointer-events-auto [&>*]:shadow-lg"/></ToastHost.Provider>;
}
