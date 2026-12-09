import sharp from 'sharp';

/** PNG RGBA, пропорции сохраняются, ничего не обрезается, апскейла нет. */
export async function toPng(src: Buffer, maxSide = 1280): Promise<Buffer> {
  return sharp(src, { density: 300 })
    .resize({ width: maxSide, height: maxSide, fit: 'inside', withoutEnlargement: true })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

export async function preview(src: Buffer, size = 96): Promise<string> {
  const buf = await sharp(src, { density: 150 })
    .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png().toBuffer();
  return 'data:image/png;base64,' + buf.toString('base64');
}

export async function meta(src: Buffer) {
  const m = await sharp(src).metadata();
  return { w: m.width ?? 0, h: m.height ?? 0, bytes: src.length };
}