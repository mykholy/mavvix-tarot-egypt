import type {Metadata,Viewport} from 'next';
import '@/styles/globals.css';
export const viewport:Viewport={themeColor:'#160F24',width:'device-width',initialScale:1,maximumScale:5};
export const metadata:Metadata={title:'Tarot Egypt',description:'Tarot Egypt — gemstones, jewelry and personal reflection experiences.',referrer:'no-referrer',icons:{icon:'/icon.svg'},robots:{index:false,follow:false}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="ar" dir="rtl"><body className="antialiased min-h-screen">{children}</body></html>}
