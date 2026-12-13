import sharp from 'sharp';

export const IMAGE_INPUT_LIMIT = 8 * 1024 * 1024;
export const IMAGE_OUTPUT_LIMIT = 1500000;
const INPUT_PIXELS = 20000000;
const FORMATS = new Set(['webp','jpeg','png']);

/**
 * Single server-side encoder for all uploaded raster images.
 * @param {Buffer} bytes
 * @param {'catalog'|'proof'} purpose
 */
export async function optimizeUploadedImage(bytes, purpose) {
  if (!bytes.length || bytes.length > IMAGE_INPUT_LIMIT) throw new Error('invalidImageSize');
  const input = sharp(bytes, {limitInputPixels: INPUT_PIXELS, failOn: 'error'});
  const info = await input.metadata();
  if (!FORMATS.has(info.format ?? '') || (info.pages ?? 1) !== 1) throw new Error('invalidImageFormat');
  // Preserve the existing bounds, EXIF orientation and higher proof quality.
  // Sharp strips metadata by default; do not retain location or EXIF metadata.
  return input.rotate().resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true})
    .webp({quality:purpose === 'proof' ? 90 : 82, alphaQuality:100}).toBuffer();
}
