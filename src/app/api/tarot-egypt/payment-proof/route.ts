import {NextRequest,NextResponse} from 'next/server';
import {adminActor,ADMIN_COOKIE,liveEnabled,canSubmitPaymentProof,storePaymentProof,readPaymentProof} from '@/lib/tarot-egypt/live-store';
import {actorCanCapability} from '@/lib/tarot-egypt/staff-model';
import {checkRateLimit,getRequestIdentity} from '@/lib/security/rate-limit';
export const runtime='nodejs';export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; sandbox"};
const json=(data:object,status=200)=>NextResponse.json(data,{status,headers});
export async function GET(request:NextRequest){
 if(!liveEnabled())return json({error:'notFound'},404);
 const actor=adminActor(request.cookies.get(ADMIN_COOKIE)?.value);if(!actor)return json({error:'unauthorized'},401);if(!actorCanCapability(actor,'paymentProofRead'))return json({error:'forbidden'},403);
 const bytes=readPaymentProof(request.nextUrl.searchParams.get('reference')??'');
 return bytes?new NextResponse(Buffer.from(bytes),{headers:{...headers,'Content-Type':'image/webp','Content-Disposition':'inline; filename="payment-proof.webp"'}}):json({error:'notFound'},404);
}
export async function POST(request:NextRequest){
 if(!liveEnabled())return json({error:'notFound'},404);
 const origin=process.env.TAROT_PUBLIC_ORIGIN||(process.env.NODE_ENV==='production'?'':request.nextUrl.origin);
 if(request.headers.get('origin')!==origin||request.headers.get('sec-fetch-site')&&request.headers.get('sec-fetch-site')!=='same-origin')return json({error:'origin'},403);
 const ip=getRequestIdentity(request),ref=request.headers.get('x-order-reference')??'',phone=request.headers.get('x-order-phone')??'';
 if(!checkRateLimit('payment-proof:'+ip,8).allowed||!checkRateLimit('payment-proof-global',120).allowed)return json({error:'rateLimit'},429);
 if(!/^TE-O-[A-F0-9]{16}$/.test(ref)||phone.length>32||!canSubmitPaymentProof(ref,phone))return json({error:'notFound'},404);
 if(!checkRateLimit('payment-proof-order:'+ref,5).allowed)return json({error:'rateLimit'},429);
 if(!['image/webp','image/jpeg','image/png'].includes(request.headers.get('content-type')??''))return json({error:'invalid'},415);
 try{const reader=request.body?.getReader();if(!reader)return json({error:'invalid'},400);const chunks:Uint8Array[]=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>8*1024*1024){await reader.cancel();return json({error:'tooLarge'},413);}chunks.push(value);}}finally{reader.releaseLock();}
 const sharp=(await import('sharp')).default;const input=sharp(Buffer.concat(chunks),{limitInputPixels:20000000,failOn:'error'}),info=await input.metadata();if(!['webp','jpeg','png'].includes(info.format??'')||(info.pages??1)!==1)return json({error:'invalid'},422);
 const bytes=await input.rotate().resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true}).webp({quality:90}).toBuffer();if(bytes.length>1500000)return json({error:'tooLarge'},413);
 return storePaymentProof(ref,phone,bytes)?json({ok:true}):json({error:'unavailable'},409);
 }catch{return json({error:'invalid'},422);}
}
