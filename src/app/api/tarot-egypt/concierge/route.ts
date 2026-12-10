import {NextRequest,NextResponse} from 'next/server';
import {checkRateLimit,getRequestIdentity} from '@/lib/security/rate-limit';
import {liveEnabled,getPublic} from '@/lib/tarot-egypt/live-store';
import {aiRecommendationSchema} from '@/lib/tarot-egypt/ai-concierge-model';
import {aiGatewayConfig,rankConcierge} from '@/lib/tarot-egypt/ai-concierge-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const json=(data:object,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
export async function POST(request:NextRequest){
 if(!liveEnabled()||!aiGatewayConfig())return json({error:'disabled'},404);
 const origin=process.env.TAROT_PUBLIC_ORIGIN||(process.env.NODE_ENV==='production'?'':request.nextUrl.origin);
 if(!origin||request.headers.get('origin')!==origin||(request.headers.get('sec-fetch-site')&&request.headers.get('sec-fetch-site')!=='same-origin'))return json({error:'origin'},403);
 if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return json({error:'invalid'},415);
 if(!checkRateLimit('tarot-ai:'+getRequestIdentity(request),5,300000).allowed||!checkRateLimit('tarot-ai-global',30,300000).allowed)return json({error:'rateLimit'},429);
 const reader=request.body?.getReader();if(!reader)return json({error:'invalid'},400);
 let size=0,raw:unknown;const chunks:Uint8Array[]=[];
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2048){await reader.cancel();return json({error:'tooLarge'},413)}chunks.push(value)}raw=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{return json({error:'invalid'},400)}finally{reader.releaseLock()}
 const parsed=aiRecommendationSchema.safeParse(raw);if(!parsed.success)return json({error:'invalid'},422);
 try{const config=getPublic();if(config.storefrontAssistance?.concierge===false||config.storefrontAssistance?.aiRanking===false)return json({error:'disabled'},404);return json(await rankConcierge(config,parsed.data))}catch{return json({error:'unavailable'},503)}
}
