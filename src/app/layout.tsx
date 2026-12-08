import type {Metadata,Viewport} from 'next';
import '@/styles/globals.css';
export const viewport:Viewport={themeColor:'#160F24',width:'device-width',initialScale:1,maximumScale:5};
export const metadata:Metadata={title:'Tarot Egypt',description:'Tarot Egypt — gemstones, jewelry and personal reflection experiences.',referrer:'no-referrer',icons:{icon:'/icon.svg'},robots:{index:false,follow:false}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="ar" dir="rtl"><head><link rel="preconnect" href="https://fonts.googleapis.com"/><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400..900&amp;family=Playfair+Display:wght@400..800&amp;family=Plus+Jakarta+Sans:wght@400..800&amp;display=swap"/></head><body className="antialiased min-h-screen">{children}</body></html>}
