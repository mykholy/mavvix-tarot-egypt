import {getPublic,liveEnabled} from '@/lib/tarot-egypt/live-store';
import {publicOrigin,productFeed,collectionFeed} from '@/lib/tarot-egypt/catalog-seo';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const missing=()=>new Response('Not found',{status:404,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function GET(_request:Request,{params}:{params:Promise<{platform:string;locale:string}>}){
 const {platform,locale:raw}=await params,origin=publicOrigin();
 if(!origin||!liveEnabled()||!['google','meta','collections'].includes(platform))return missing();
 const extension=platform==='collections'?'.json':'.xml';if(!raw.endsWith(extension))return missing();const locale=raw.slice(0,-extension.length);if(locale!=='ar'&&locale!=='en')return missing();
 const c=getPublic();if(!c.catalogFeed?.enabled)return missing();
 const json=platform==='collections';const content=json?JSON.stringify(collectionFeed(c,origin,locale)):productFeed(c,origin,locale,platform as 'google'|'meta');
 return new Response(content,{headers:{'Content-Type':json?'application/json; charset=utf-8':'application/xml; charset=utf-8','Cache-Control':'public, max-age=60','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex'}});
}
