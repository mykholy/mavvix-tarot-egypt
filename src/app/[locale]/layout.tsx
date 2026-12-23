import type {Metadata} from 'next';
import {getPublic,liveEnabled} from '@/lib/tarot-egypt/live-store';
import {notFound} from 'next/navigation';
import {DocumentLocale} from '@/components/tarot-egypt/DocumentLocale';
export async function generateMetadata({params}:{params:Promise<{locale:string}>}):Promise<Metadata>{
 const {locale}=await params;if(!liveEnabled()||(locale!=='ar'&&locale!=='en'))return {};
 const c=getPublic(),version=c.logo??'default';
 return {manifest:'/'+locale+'/tarot-egypt-manifest',icons:{icon:[
  {url:'/favicon.ico',type:'image/x-icon',sizes:'16x16 32x32 48x48'},
  {url:'/brand-icon/96',type:'image/png',sizes:'96x96'},
  {url:'/brand-icon/48?v='+version,type:'image/png',sizes:'48x48'}
 ],apple:[{url:'/brand-icon/180?v='+version,type:'image/png',sizes:'180x180'}]}};
}
export default async function LocaleLayout({children,params}:{children:React.ReactNode;params:Promise<{locale:string}>}){const {locale}=await params;if(locale!=='ar'&&locale!=='en')notFound();return <div lang={locale} dir={locale==='ar'?'rtl':'ltr'} className={locale==='ar'?'font-arabic':'font-sans'}><DocumentLocale locale={locale}/>{children}</div>}
