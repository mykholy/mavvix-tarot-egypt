import {randomBytes} from 'node:crypto';
import {NextRequest} from 'next/server';
import {adminActor,ADMIN_COOKIE,getAdLandingSettings,liveEnabled} from '@/lib/tarot-egypt/live-store';
import {CUSTOMER_COOKIE} from '@/lib/tarot-egypt/customer-account-store';
import {actorCanCapability} from '@/lib/tarot-egypt/staff-model';
import {featureFlags} from '@/lib/tarot-egypt/feature-server';
import {defaultAdPixels} from '@/lib/tarot-egypt/ad-pixel-settings';
import {runtimePixels,landingHeaders,renderAdLanding} from '@/lib/tarot-egypt/ad-pixel-landing.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const notFound=()=>new Response('Not found',{status:404,headers:{'Cache-Control':'private, no-store'}});
export async function GET(request:NextRequest,{params}:{params:Promise<{locale:string}>}){
 const {locale}=await params;
 if((locale!=='ar'&&locale!=='en')||!liveEnabled()||!featureFlags().adPixels)return notFound();
 const preview=request.nextUrl.searchParams.get('preview')==='1';
 if(preview){const actor=adminActor(request.cookies.get(ADMIN_COOKIE)?.value);if(!actor||actor.role!=='owner'&&(!featureFlags().adPixels||!actorCanCapability(actor,'adPixelRead')||!actorCanCapability(actor,'adPixelPreview')))return notFound();}
 const {settings,brand}=getAdLandingSettings(),value=settings??defaultAdPixels();
 if(!preview&&!value.enabled)return notFound();
 // Never load vendor code into a document with an existing authenticated session.
 const signedIn=request.cookies.has(ADMIN_COOKIE)||request.cookies.has(CUSTOMER_COOKIE);
 const config=runtimePixels(value,{preview,signedIn,runtimeApproved:process.env.TAROT_AD_PIXEL_RUNTIME_APPROVED==='1',kill:process.env.TAROT_AD_PIXEL_KILL_SWITCH==='1'});
 const nonce=randomBytes(24).toString('base64');
 return new Response(renderAdLanding(locale,config,nonce,{brand:brand[locale],heading:value.heading[locale],description:value.description[locale],cta:value.cta[locale],image:value.image,preview}),{headers:landingHeaders(nonce,Object.keys(config).length>0)});
}
