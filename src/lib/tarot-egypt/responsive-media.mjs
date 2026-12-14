import sharp from 'sharp';
export const MEDIA_WIDTHS = [240,320,400,480,640,960,1280];
const CACHE_BYTES = 24 * 1024 * 1024;
const CACHE_ENTRIES = 128;
const cache = new Map();
const pending = new Map();
let totalBytes = 0;
/** @param {Buffer} bytes @param {number} width */
export async function resizeMediaImage(bytes,width){
  if(!MEDIA_WIDTHS.includes(width))throw new Error('invalidWidth');
  const input=sharp(bytes,{limitInputPixels:20000000,failOn:'error'});
  const info=await input.metadata();
  if(info.format!=='webp'||(info.pages??1)!==1)throw new Error('invalidImage');
  if((info.width??0)<=width)return bytes;
  const result=await input.resize({width,withoutEnlargement:true}).webp({quality:80,alphaQuality:100}).toBuffer();
  return result;
}
/**
 * Call only after the caller verifies visibility or authorization.
 * The bounded cache stores content-addressed bytes, never authorization.
 * Return null under load so the caller can redirect to the original.
 * @param {string} id @param {Buffer} bytes @param {number} width
 * @returns {Promise<Buffer|null>}
 */
export async function cachedMediaImage(id,bytes,width){
  if(!MEDIA_WIDTHS.includes(width))throw new Error('invalidWidth');
  const key=id+':'+width;
  const hit=cache.get(key);
  if(hit){cache.delete(key);cache.set(key,hit);return hit;}
  const active=pending.get(key);if(active)return active;
  if(pending.size>=3)return null;
  const work=resizeMediaImage(bytes,width).then(result=>{
    if(result.length<=CACHE_BYTES){
      while(cache.size>=CACHE_ENTRIES||totalBytes+result.length>CACHE_BYTES){
        const oldest=cache.keys().next().value;
        if(oldest===undefined)break;
        totalBytes-=cache.get(oldest).length;cache.delete(oldest);
      }
      cache.set(key,result);totalBytes+=result.length;
    }
    return result;
  }).finally(()=>pending.delete(key));
  pending.set(key,work);return work;
}
