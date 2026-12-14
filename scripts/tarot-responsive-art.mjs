import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile,readdir,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const root='public/assets/tarot-egypt/generated';
const manifest=JSON.parse(await readFile(root+'/manifest.json','utf8'));
const widths=[240,400,640,960,1280],out=root+'/responsive';
await mkdir(out,{recursive:true});
const expected=new Set();let total=0,originalTotal=0,count=0;
for(const [name,meta] of Object.entries(manifest)){
 assert.match(name,/^[A-Za-z0-9-]+$/);assert.match(meta.sha256,/^[a-f0-9]{64}$/);
 const original=await readFile(root+'/'+name+'.webp');
 assert.equal(createHash('sha256').update(original).digest('hex'),meta.sha256);
 originalTotal+=original.length;
 for(const width of widths.filter(w=>w<meta.width)){
  const filename=name+'-'+meta.sha256.slice(0,12)+'-v1-'+width+'.webp';
  expected.add(filename);
  const bytes=await sharp(original,{failOn:'error'}).resize({width,withoutEnlargement:true}).webp({quality:80,effort:4}).toBuffer();
  const info=await sharp(bytes).metadata();
  assert.equal(info.format,'webp');assert.equal(info.width,width);assert.equal(info.height,Math.round(meta.height*width/meta.width));
  assert.ok(bytes.length<=160*1024,filename+' exceeds image budget');
  if(width<=400)assert.ok(bytes.length<original.length,filename+' did not reduce transfer size');
  await writeFile(out+'/'+filename,bytes);total+=bytes.length;count++;
 }
}
for(const name of await readdir(out)){if(/^[A-Za-z0-9-]+-v1-\d+\.webp$/.test(name)&&!expected.has(name))await rm(out+'/'+name);}
assert.ok(total<=12*1024*1024,'responsive derivative disk budget exceeded');
console.log('PASS '+count+' responsive static WebP variants, '+total+' bytes on disk; originals unchanged ('+originalTotal+' bytes).');
