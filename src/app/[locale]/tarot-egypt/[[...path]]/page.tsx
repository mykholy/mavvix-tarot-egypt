import {notFound} from 'next/navigation';
import {cookies} from 'next/headers';
import {liveEnabled,getPublic,getAdmin,adminActor,ADMIN_COOKIE} from '@/lib/tarot-egypt/live-store';
import {LiveStorefront} from '@/components/tarot-egypt/LiveStorefront';
import {AdminLogin,LiveAdmin} from '@/components/tarot-egypt/LiveAdmin';
import {StaffWorkspace} from '@/components/tarot-egypt/StaffWorkspace';
import type {Metadata} from 'next';
export const dynamic='force-dynamic';
export const runtime='nodejs';
type Props={params:Promise<{locale:string;path?:string[]}>};
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {locale,path=[]}=await params;if(!liveEnabled()||(locale!=='ar'&&locale!=='en'))return {robots:{index:false,follow:false}};
 if(path[0]==='admin'||path[0]==='track')return {title:'Tarot Egypt',robots:{index:false,follow:false}};
 const c=getPublic(),p=path[0]==='products'?c.products.find(x=>x.id===path[1]):null,a=path[0]==='journal'?c.articles?.find(x=>x.id===path[1]):null;
 return {title:(p?.name[locale]??a?.title[locale]??c.brand[locale])+' | Tarot Egypt',description:(p?.description[locale]??a?.excerpt[locale]??c.intro[locale]).slice(0,160),robots:{index:true,follow:true}};
}
export default async function Page({params}:Props){
 const {locale,path=[]}=await params;if(!liveEnabled()||(locale!=='ar'&&locale!=='en'))notFound();
 if(path.length===1&&path[0]==='admin'){const token=(await cookies()).get(ADMIN_COOKIE)?.value;const actor=adminActor(token);return !actor?<AdminLogin locale={locale}/>:actor.role==='owner'?<LiveAdmin locale={locale} initial={getAdmin()}/>:<StaffWorkspace locale={locale} actor={actor}/>;}
 const config=getPublic();
 if(path.length>2||(path.length===1&&!['shop','sessions','about','guide','track','privacy','terms','gifts','journal','faq','contact'].includes(path[0]))||(path.length===2&&!(path[0]==='products'&&config.products.some(x=>x.id===path[1])||path[0]==='collections'&&config.categories.some(x=>x.id===path[1])||path[0]==='journal'&&config.articles?.some(x=>x.id===path[1]))))notFound();
 return <LiveStorefront key={locale+'/'+path.join('/')} locale={locale} initial={config} path={path}/>;
}
