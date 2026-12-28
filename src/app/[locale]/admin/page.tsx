import {notFound} from 'next/navigation';
import {staffSectionAccess,resolveStaffSection} from '@/lib/tarot-egypt/admin-section-policy';
import {featureFlags} from '@/lib/tarot-egypt/feature-server';
import {cookies} from 'next/headers';
import {liveEnabled,getPublic,getAdmin,adminActor,ADMIN_COOKIE} from '@/lib/tarot-egypt/live-store';
import {AdminLogin,LiveAdmin} from '@/components/tarot-egypt/LiveAdmin';
import {AdminToastProvider} from '@/components/tarot-egypt/AdminToastProvider';
import {StaffWorkspace} from '@/components/tarot-egypt/StaffWorkspace';
import type {Metadata,Viewport} from 'next';
import type {PixelRuntimeStatus} from '@/lib/tarot-egypt/ad-pixel-settings';

export const dynamic='force-dynamic';
export const runtime='nodejs';
type Props={params:Promise<{locale:string}>;searchParams:Promise<{section?:string|string[]}>};
export async function generateViewport({params}:Props):Promise<Viewport>{
 const {locale}=await params;
 return {themeColor:liveEnabled()&&(locale==='ar'||locale==='en')?getPublic().primary:'#160F24',width:'device-width',initialScale:1,maximumScale:5};
}
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {locale}=await params;
 return { ...(liveEnabled()&&(locale==='ar'||locale==='en')?{title:getPublic().brand[locale]}:{}),robots:{index:false,follow:false}};
}
export default async function AdminPage({params,searchParams}:Props){
 const {locale}=await params;
 if(!liveEnabled()||(locale!=='ar'&&locale!=='en'))notFound();
 const token=(await cookies()).get(ADMIN_COOKIE)?.value;
 const actor=adminActor(token);
 const {section}=await searchParams;
 const initialTab=typeof section==='string'?section:undefined;
 const features=featureFlags();
 const pixelRuntime:PixelRuntimeStatus=process.env.TAROT_AD_PIXEL_KILL_SWITCH==='1'?'kill-switch':process.env.TAROT_AD_PIXEL_RUNTIME_APPROVED==='1'?'approved':'blocked';
 if(actor?.role==='owner')return <AdminToastProvider locale={locale}><LiveAdmin locale={locale} initial={getAdmin()} initialTab={initialTab} features={features} pixelRuntime={pixelRuntime}/></AdminToastProvider>;
 const identity=getPublic();
 return !actor?<AdminLogin locale={locale} brand={identity.brand[locale]} logo={identity.logo}/>:<AdminToastProvider locale={locale}><StaffWorkspace locale={locale} actor={actor} printBrand={{brand:identity.brand,logo:identity.logo,phone:identity.phone,email:identity.email,whatsapp:identity.whatsapp,address:identity.address,primary:identity.primary}} brand={identity.brand[locale]} initialTab={resolveStaffSection(initialTab,staffSectionAccess(actor,features))} features={features} pixelRuntime={pixelRuntime}/></AdminToastProvider>;
}
