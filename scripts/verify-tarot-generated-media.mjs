import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const root='public/assets/tarot-egypt/generated';
const manifest=JSON.parse(await readFile(root+'/manifest.json','utf8'));
assert.equal(Object.keys(manifest).length,35);
const files=(await readdir(root)).filter(x=>x.endsWith('.webp')).sort();
assert.deepEqual(files,Object.keys(manifest).map(x=>x+'.webp').sort());
// Release budgets are intentionally above the current measured assets; fail on regressions.
const IMAGE_BUDGET=160*1024,TOTAL_BUDGET=4*1024*1024;
let totalBytes=0;
for(const [name,meta] of Object.entries(manifest)){
 const image=await readFile(root+'/'+name+'.webp');
 assert.equal(meta.path,'/assets/tarot-egypt/generated/'+name+'.webp');
 assert.equal(image.length,meta.bytes,name+' byte count');
 assert.ok(image.length<=IMAGE_BUDGET,name+' exceeds 160 KiB image budget');
 totalBytes+=image.length;
 assert.equal(createHash('sha256').update(image).digest('hex'),meta.sha256,name+' sha256');
 const dimensions=await sharp(image).metadata();
 await sharp(image,{failOn:'error'}).raw().toBuffer();
 assert.equal(dimensions.format,'webp');assert.equal(dimensions.width,meta.width);assert.equal(dimensions.height,meta.height);
}
assert.ok(totalBytes<=TOTAL_BUDGET,'Generated images exceed 4 MiB total budget');
console.log('PASS all 35 generated WebP files, checksums, dimensions, manifest paths and byte budgets: '+totalBytes+' bytes');

// Uploaded-media encoder: verify new narrow widths without touching production media or auth.
const {resizeMediaImage,MEDIA_WIDTHS,cachedMediaImage}=await import('../src/lib/tarot-egypt/responsive-media.mjs');
const source=await readFile(root+'/category-bracelets.webp');
for(const width of [240,400,480]){assert.ok(MEDIA_WIDTHS.includes(width));const image=await resizeMediaImage(source,width);const meta=await sharp(image).metadata();assert.equal(meta.width,width);assert.equal(meta.height,width);assert.equal(meta.format,'webp');assert.ok(image.length<source.length);assert.deepEqual(await cachedMediaImage('qa-'+width,source,width),image);}
await assert.rejects(resizeMediaImage(source,241),/invalidWidth/);
console.log('PASS uploaded WebP narrow sizes, image dimensions, reduced bytes and width allowlist');
