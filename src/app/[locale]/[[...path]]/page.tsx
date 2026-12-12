import {lunarSettings} from '@/lib/tarot-egypt/lunar-zodiac';
import {notFound} from 'next/navigation';
import {cookies} from 'next/headers';
import {CUSTOMER_COOKIE} from '@/lib/tarot-egypt/customer-account-store';
import {liveEnabled,getPublic,getAdmin,adminActor,ADMIN_COOKIE,getCustomerActor} from '@/lib/tarot-egypt/live-store';
import {aiGatewayConfig} from '@/lib/tarot-egypt/ai-concierge-server';
import {LiveStorefront} from '@/components/tarot-egypt/LiveStorefront';
import {AdminLogin,LiveAdmin} from '@/components/tarot-egypt/LiveAdmin';
import {StaffWorkspace} from '@/components/tarot-egypt/StaffWorkspace';
import type {Metadata,Viewport} from 'next';
import {pageSEO,productStructuredData} from '@/lib/tarot-egypt/catalog-seo';
export const dynamic='force-dynamic';
export const runtime='nodejs';
type Props={params:Promise<{locale:string;path?:string[]}>;searchParams:Promise<{section?:string|string[]}>};
export async function generateViewport({params}:Props):Promise<Viewport>{const {locale}=await params;return {themeColor:liveEnabled()&&(locale==='ar'||locale==='en')?getPublic().primary:'#160F24',width:'device-width',initialScale:1,maximumScale:5};}
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {locale,path=[]}=await params;if(!liveEnabled()||(locale!=='ar'&&locale!=='en'))return {robots:{index:false,follow:false}};
 const c=getPublic();
 if(path[0]==='admin'||path[0]==='track'||path[0]==='account')return {title:c.brand[locale],robots:{index:false,follow:false}};
 const version=c.logo??'default';return {...pageSEO(c,locale,path),manifest:'/'+locale+'/tarot-egypt-manifest',icons:{icon:[{url:'/brand-icon/48?v='+version,type:'image/png',sizes:'48x48'}],apple:[{url:'/brand-icon/180?v='+version,type:'image/png',sizes:'180x180'}]},appleWebApp:{capable:true,title:c.brand[locale],statusBarStyle:'default'}};
}
export default async function Page({params,searchParams}:Props){
 const {locale,path=[]}=await params;if(!liveEnabled()||(locale!=='ar'&&locale!=='en'))notFound();
 if(path.length===1&&path[0]==='admin'){const token=(await cookies()).get(ADMIN_COOKIE)?.value;const actor=adminActor(token);const {section}=await searchParams;if(actor?.role==='owner'){return <LiveAdmin locale={locale} initial={getAdmin()} initialTab={typeof section==='string'?section:undefined}/>;}const identity=getPublic();return !actor?<AdminLogin locale={locale} brand={identity.brand[locale]} logo={identity.logo}/>:<StaffWorkspace locale={locale} actor={actor} brand={identity.brand[locale]} initialTab={typeof section==='string'?section:undefined}/>;}
 const config=getPublic();
 if(path[0]==='arabic-lunar-zodiac'&&!lunarSettings(config.lunarZodiac).enabled)notFound();
 if(path.length>2||(path.length===1&&!['arabic-lunar-zodiac','shop','sessions','about','guide','track','privacy','terms','gifts','journal','faq','contact','account'].includes(path[0]))||(path.length===2&&!(path[0]==='products'&&config.products.some(x=>x.id===path[1])||path[0]==='collections'&&config.categories.some(x=>x.id===path[1])||path[0]==='journal'&&config.articles?.some(x=>x.id===path[1])||path[0]==='campaigns'&&config.campaigns?.some(x=>x.id===path[1]))))notFound();
 const schema=path[0]==='products'&&path.length===2?productStructuredData(config,locale,path[1]):null;
 return <>{schema&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/>}<LiveStorefront key={locale+'/'+path.join('/')} locale={locale} initial={config} path={path} aiEnabled={!!aiGatewayConfig()} customerSignedIn={!!getCustomerActor((await cookies()).get(CUSTOMER_COOKIE)?.value)}/></>;
}
