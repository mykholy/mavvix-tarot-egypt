'use client';
import type {ComponentPropsWithoutRef} from 'react';
import {cartNeedsNavigationWarning} from './store-cart';
/** Native document navigation, even when RSC requests fail. Preserve ordinary
 * modified clicks; warn only when a same-tab navigation would lose a memory-only bag. */
export default function StoreLink({onClick,...props}:ComponentPropsWithoutRef<'a'>){
 return <a {...props} onClick={event=>{
  const anchor=event.currentTarget;
  if(!event.defaultPrevented&&event.button===0&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey&&(!anchor.target||anchor.target==='_self')&&!anchor.hasAttribute('download')){
   const url=new URL(anchor.href,location.href);
   if(['http:','https:'].includes(url.protocol)&&!(url.origin===location.origin&&url.pathname===location.pathname&&url.search===location.search&&url.hash)&&cartNeedsNavigationWarning()){
    if(!window.confirm(document.documentElement.lang==='ar'?'المتصفح لا يحفظ السلة. قد تفقدين محتوياتها عند الانتقال. هل تريدين المتابعة؟':'Your browser cannot save the shopping bag. Leaving may clear it. Continue?')){event.preventDefault();return;}
   }
  }
  onClick?.(event);
 }}/>;
}
