import {NextRequest,NextResponse} from 'next/server';
import {liveEnabled,adminActor,ADMIN_COOKIE,storeMedia,readMedia,listMedia} from '@/lib/tarot-egypt/live-store';
import {actorCanCapability} from '@/lib/tarot-egypt/staff-model';
import {checkRateLimit,getRequestIdentity} from '@/lib/security/rate-limit';
export const runtime='nodejs';export const dynamic='force-dynamic';
const json=(body:object,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!liveEnabled())return json({error:'notFound'},404);
 try{const {id}=await params;const authenticated=actorCanCapability(adminActor(request.cookies.get(ADMIN_COOKIE)?.value)??undefined,'mediaRead');if(id==='library'){if(!authenticated)return json({error:'unauthorized'},401);const page=Number(request.nextUrl.searchParams.get('page')??'1');if(!Number.isSafeInteger(page)||page<1||page>100000)return json({error:'invalid'},422);const folder=request.nextUrl.searchParams.get('folder')??'all',query=request.nextUrl.searchParams.get('q')??'';if(!['all','unassigned','archived'].includes(folder)&&!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(folder)||query.length>120)return json({error:'invalid'},422);return json(listMedia(page,folder,query.trim()));}const bytes=readMedia(id,authenticated);return bytes?new NextResponse(Buffer.from(bytes),{headers:{'Content-Type':'image/webp','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}}):json({error:'notFound'},404);}catch{return json({error:'unavailable'},503);}
}
export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!liveEnabled()||(await params).id!=='upload')return json({error:'notFound'},404);
 try{
 const actor=adminActor(request.cookies.get(ADMIN_COOKIE)?.value);if(!actor||!actorCanCapability(actor,'mediaUpload'))return json({error:'unauthorized'},401);
 if(request.headers.get('origin')!==(process.env.TAROT_PUBLIC_ORIGIN||(process.env.NODE_ENV==='production'?'':request.nextUrl.origin)))return json({error:'origin'},403);
 if(!checkRateLimit('tarot-live-media:'+getRequestIdentity(request),30).allowed)return json({error:'rateLimit'},429);
 if(!['image/webp','image/jpeg','image/png'].includes(request.headers.get('content-type')??''))return json({error:'invalid'},415);
 const reader=request.body?.getReader();if(!reader)return json({error:'invalid'},400);const chunks:Uint8Array[]=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>8*1024*1024){await reader.cancel();return json({error:'tooLarge'},413);}chunks.push(value);}}finally{reader.releaseLock();}
 const sharp=(await import('sharp')).default;const input=sharp(Buffer.concat(chunks),{limitInputPixels:20000000,failOn:'error'});const info=await input.metadata();if(!['webp','jpeg','png'].includes(info.format??'')||(info.pages??1)!==1)return json({error:'invalid'},422);
 const bytes=await input.rotate().resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true}).webp({quality:82}).toBuffer();if(bytes.length>1500000)return json({error:'tooLarge'},413);
 const id=storeMedia(bytes,actor);return id?json({id}):json({error:'capacity'},507);
 }catch{return json({error:'invalid'},422);}
}
