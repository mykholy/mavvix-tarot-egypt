import {NextResponse} from 'next/server';
import {getPublic,liveEnabled} from '@/lib/tarot-egypt/live-store';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(_request:Request,{params}:{params:Promise<{locale:string}>}){
 const {locale}=await params;if(!liveEnabled()||locale!=='ar'&&locale!=='en')return new NextResponse(null,{status:404});
 const c=getPublic(),base='/'+locale,version=c.logo??'default';
 return NextResponse.json({id:'/tarot-egypt-store',name:c.brand[locale],short_name:c.brand[locale].slice(0,28),description:c.intro[locale].slice(0,160),lang:locale,dir:locale==='ar'?'rtl':'ltr',start_url:base,scope:base,display:'standalone',categories:['shopping','lifestyle'],background_color:c.surface,theme_color:c.primary,icons:[192,512].map(size=>({src:'/brand-icon/'+size+'?v='+version,sizes:size+'x'+size,type:'image/png',purpose:'any'}))},{headers:{'Content-Type':'application/manifest+json','Cache-Control':'no-store'}});
}
