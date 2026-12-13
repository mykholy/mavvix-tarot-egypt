import type {Metadata,Viewport} from 'next';
import '@/styles/globals.css';
import {headers} from 'next/headers';
export const viewport:Viewport={themeColor:'#160F24',width:'device-width',initialScale:1,maximumScale:5};
export const metadata:Metadata={title:'Tarot Egypt',description:'Tarot Egypt — gemstones, jewelry and personal reflection experiences.',referrer:'no-referrer',icons:{icon:'/icon.svg'},robots:{index:false,follow:false}};
export default async function RootLayout({children}:{children:React.ReactNode}){const locale=(await headers()).get('x-tarot-document-locale')==='en'?'en':'ar';return <html lang={locale} dir={locale==='ar'?'rtl':'ltr'}><body className="antialiased min-h-screen">{children}</body></html>}
