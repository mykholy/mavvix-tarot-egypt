'use client';
type Cart=Record<string,number>;
const key='tarot-egypt-live-cart';
let fallback='{}',memoryOnly=false;
export function snap(){if(!memoryOnly){try{fallback=sessionStorage.getItem(key)??'{}'}catch{memoryOnly=true}}return fallback;}
export function subscribe(cb:()=>void){window.addEventListener('tarot-live-cart',cb);return()=>window.removeEventListener('tarot-live-cart',cb)}
export function parse(raw:string):Cart{try{return Object.fromEntries(Object.entries(JSON.parse(raw)).filter(([id,n])=>/^[a-z0-9-]{1,60}(?::[a-z0-9-]{1,60})?$/.test(id)&&typeof n==='number'&&Number.isInteger(n)&&n>0&&n<=50)) as Cart}catch{return {}}}
export function updateCart(c:Cart){fallback=JSON.stringify(c);try{sessionStorage.setItem(key,fallback);memoryOnly=sessionStorage.getItem(key)!==fallback}catch{memoryOnly=true}window.dispatchEvent(new Event('tarot-live-cart'))}
export function cartNeedsNavigationWarning(){const current=snap();return memoryOnly&&Object.keys(parse(current)).length>0;}
