import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {optimizeUploadedImage,IMAGE_INPUT_LIMIT,IMAGE_OUTPUT_LIMIT} from '../src/lib/tarot-egypt/image-optimization.mjs';

test('JPEG, PNG and WebP are normalized to bounded static WebP for every upload purpose', async () => {
  for (const format of ['jpeg','png','webp']) {
    const source=await sharp({create:{width:2100,height:1050,channels:3,background:'#74526c'}}).toFormat(format).toBuffer();
    for (const purpose of ['catalog','proof']) {
      const result=await optimizeUploadedImage(source,purpose);
      const info=await sharp(result).metadata();
      assert.equal(info.format,'webp');
      assert.equal(info.width,1600);
      assert.equal(info.height,800);
      assert.ok(result.length<=IMAGE_OUTPUT_LIMIT);
      assert.equal(info.exif,undefined);
    }
  }
});
test('preserves transparent pixels, never upscales and honors orientation', async () => {
  const source=await sharp({create:{width:40,height:30,channels:4,background:{r:20,g:30,b:40,alpha:0}}}).png().toBuffer();
  const result=await optimizeUploadedImage(source,'catalog');
  const info=await sharp(result).metadata();
  assert.equal(info.hasAlpha,true);assert.equal(info.width,40);assert.equal(info.height,30);
  const raw=await sharp(result).ensureAlpha().raw().toBuffer();assert.equal(raw[3],0);
  const rotated=await sharp({create:{width:80,height:40,channels:3,background:'red'}}).jpeg().withMetadata({orientation:6}).toBuffer();
  const rotatedInfo=await sharp(await optimizeUploadedImage(rotated,'catalog')).metadata();
  assert.equal(rotatedInfo.width,40);assert.equal(rotatedInfo.height,80);assert.equal(rotatedInfo.exif,undefined);
});
test('rejects malformed, oversize and SVG content', async () => {
  for(const value of [Buffer.alloc(0),Buffer.from('bad'),Buffer.alloc(IMAGE_INPUT_LIMIT+1),Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>')]){
    await assert.rejects(optimizeUploadedImage(value,'catalog'));
  }
});

import {resizeMediaImage,cachedMediaImage} from '../src/lib/tarot-egypt/responsive-media.mjs';
test('responsive WebP derivatives have bounded width, retain alpha and never upscale',async()=>{
 const original=await sharp({create:{width:1600,height:800,channels:4,background:{r:80,g:25,b:60,alpha:0.5}}}).webp().toBuffer();
 for(const w of [320,640,960,1280]){const result=await resizeMediaImage(original,w);const meta=await sharp(result).metadata();assert.equal(meta.width,w);assert.equal(meta.height,w/2);assert.equal(meta.format,'webp');assert.equal(meta.hasAlpha,true);}
 const small=await resizeMediaImage(original,320);assert.deepEqual(await resizeMediaImage(small,640),small);await assert.rejects(resizeMediaImage(original,321));
 const [a,b]=await Promise.all([cachedMediaImage('qa-id',original,640),cachedMediaImage('qa-id',original,640)]);assert.deepEqual(a,b);assert.equal(await cachedMediaImage('qa-id',original,640),a);
});
