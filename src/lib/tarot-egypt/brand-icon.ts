import {NextResponse} from 'next/server';
import {getPublic,liveEnabled,readMedia} from '@/lib/tarot-egypt/live-store';

const responseHeaders={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const icoSizes=[16,32,48];
export const pngIconSizes=[48,96,180,192,512];

async function renderIcons(sizes:number[]){
 const c=getPublic(),sharp=(await import('sharp')).default,bytes=c.logo?readMedia(c.logo):null;
 const fallback=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="'+c.primary+'"/><g fill="none" stroke="'+c.accent+'" stroke-width="2.5" stroke-linejoin="round"><path d="M32 47C12 41 10 25 10 21c13 2 22 12 22 26Zm0 0C52 41 54 25 54 21c-13 2-22 12-22 26Zm0 0c-18-17-13-30 0-39 13 9 18 22 0 39ZM18 51h28"/></g></svg>');
 return Promise.all(sizes.map(n=>sharp(bytes?Buffer.from(bytes):fallback,{limitInputPixels:3000000}).resize(n,n,{fit:'contain',background:c.primary}).png().toBuffer()));
}

// ICO stores a directory of PNG-encoded images, each sized for a browser tab.
function encodeIco(images:Buffer[],sizes:number[]){
 const header=Buffer.alloc(6+16*images.length);
 header.writeUInt16LE(1,2);
 header.writeUInt16LE(images.length,4);
 let offset=header.length;
 for(let i=0;i<images.length;i++){
  const entry=6+i*16;
  header[entry]=sizes[i];header[entry+1]=sizes[i];
  header.writeUInt16LE(1,entry+4);header.writeUInt16LE(32,entry+6);
  header.writeUInt32LE(images[i].length,entry+8);header.writeUInt32LE(offset,entry+12);
  offset+=images[i].length;
 }
 return Buffer.concat([header,...images]);
}

export async function brandIconResponse(size:number|'ico'){
 if(!liveEnabled()||(size!=='ico'&&!pngIconSizes.includes(size)))return new NextResponse(null,{status:404,headers:responseHeaders});
 try{
  const images=await renderIcons(size==='ico'?icoSizes:[size]);
  const body=size==='ico'?encodeIco(images,icoSizes):images[0];
  return new NextResponse(new Uint8Array(body),{headers:{...responseHeaders,'Content-Type':size==='ico'?'image/x-icon':'image/png'}});
 }catch{return new NextResponse(null,{status:503,headers:responseHeaders});}
}
