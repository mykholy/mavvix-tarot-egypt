'use client';

import {useEffect} from 'react';

export function DocumentLocale({locale}:{locale:'ar'|'en'}){
 useEffect(()=>{
  document.documentElement.lang=locale;
  document.documentElement.dir=locale==='ar'?'rtl':'ltr';
 },[locale]);
 return null;
}
