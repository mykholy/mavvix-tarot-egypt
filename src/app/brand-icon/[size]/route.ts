import {NextResponse} from 'next/server';
import {getPublic,liveEnabled,readMedia} from '@/lib/tarot-egypt/live-store';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(_request:Request,{params}:{params:Promise<{size:string}>}){
 const {size}=await params;if(!liveEnabled()||!['48','180','192','512'].includes(size))return new NextResponse(null,{status:404});
 try{
 const c=getPublic(),n=Number(size),sharp=(await import('sharp')).default,bytes=c.logo?readMedia(c.logo):null;
 const fallback=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="'+c.primary+'"/><g fill="none" stroke="'+c.accent+'" stroke-width="2.5" stroke-linejoin="round"><path d="M32 47C12 41 10 25 10 21c13 2 22 12 22 26Zm0 0C52 41 54 25 54 21c-13 2-22 12-22 26Zm0 0c-18-17-13-30 0-39 13 9 18 22 0 39ZM18 51h28"/></g></svg>');
 const png=await sharp(bytes?Buffer.from(bytes):fallback,{limitInputPixels:3000000}).resize(n,n,{fit:'contain',background:c.primary}).png().toBuffer();
 return new NextResponse(new Uint8Array(png),{headers:{'Content-Type':'image/png','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 }catch{return new NextResponse(null,{status:503,headers:{'Cache-Control':'no-store'}})}
}
