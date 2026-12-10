import {randomBytes} from 'node:crypto';
import {approvedPixels,landingHeaders,renderAdLanding} from '@/lib/tarot-egypt/ad-pixel-landing.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request: Request, {params}: {params: Promise<{locale:string}>}) {
  const {locale}=await params;
  if (locale!=='ar'&&locale!=='en') return new Response('Not found',{status:404});
  const config=approvedPixels(process.env);
  if (process.env.TAROT_AD_LANDING_ENABLED!=='1') return new Response('Not found',{status:404,headers:{'Cache-Control':'no-store'}});
  const nonce=randomBytes(24).toString('base64');
  return new Response(renderAdLanding(locale,config,nonce),{headers:landingHeaders(nonce,Object.keys(config).length>0)});
}
