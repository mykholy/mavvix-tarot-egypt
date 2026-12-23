import {brandIconResponse,pngIconSizes} from '@/lib/tarot-egypt/brand-icon';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(_request:Request,{params}:{params:Promise<{size:string}>}){
 const {size}=await params;
 return brandIconResponse(pngIconSizes.find(n=>String(n)===size)??NaN);
}
