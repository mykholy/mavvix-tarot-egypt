import {z} from 'zod';
export function isCustomCtaUrl(value:string):boolean{
 if(value.length>2048||value!==value.trim()||/[\s\\\u0000-\u001f\u007f]/.test(value)||!/^https:\/\//i.test(value))return false;
 try{const parsed=new URL(value);return parsed.protocol==='https:'&&!!parsed.hostname&&!parsed.username&&!parsed.password}catch{return false}
}
export const customCtaUrlSchema=z.string().refine(isCustomCtaUrl,'Use a valid HTTPS URL without credentials');
export function ctaHref(fallback:string,customUrl?:string){return customUrl&&isCustomCtaUrl(customUrl)?customUrl:fallback;}
