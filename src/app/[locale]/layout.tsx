import {notFound} from 'next/navigation';
import {DocumentLocale} from '@/components/tarot-egypt/DocumentLocale';
export default async function LocaleLayout({children,params}:{children:React.ReactNode;params:Promise<{locale:string}>}){const {locale}=await params;if(locale!=='ar'&&locale!=='en')notFound();return <div lang={locale} dir={locale==='ar'?'rtl':'ltr'} className={locale==='ar'?'font-arabic':'font-sans'}><DocumentLocale locale={locale}/>{children}</div>}
