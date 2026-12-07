import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const root='public/assets/tarot-egypt/generated';
const manifest=JSON.parse(await readFile(root+'/manifest.json','utf8'));
assert.equal(Object.keys(manifest).length,35);
const files=(await readdir(root)).filter(x=>x.endsWith('.webp')).sort();
assert.deepEqual(files,Object.keys(manifest).map(x=>x+'.webp').sort());
for(const [name,meta] of Object.entries(manifest)){
 const image=await readFile(root+'/'+name+'.webp');
 assert.equal(meta.path,'/assets/tarot-egypt/generated/'+name+'.webp');
 assert.equal(image.length,meta.bytes,name+' byte count');
 assert.equal(createHash('sha256').update(image).digest('hex'),meta.sha256,name+' sha256');
 const dimensions=await sharp(image).metadata();
 await sharp(image,{failOn:'error'}).raw().toBuffer();
 assert.equal(dimensions.format,'webp');assert.equal(dimensions.width,meta.width);assert.equal(dimensions.height,meta.height);
}
console.log('PASS all 35 generated WebP files, checksums, dimensions and manifest paths');
