// Reads the pixel size of an image, so that pages can reserve its space.
import fs from 'node:fs';

export function imageSize(file) {
  const b = fs.readFileSync(file);
  if (file.endsWith('.svg')) {
    const m = /viewBox="([\d.\s-]+)"/.exec(b.toString('utf8', 0, 4000));
    const [, , w, h] = m[1].trim().split(/\s+/).map(Number);
    const scale = w < 400 ? 1 : 800 / w;
    return { width: Math.round(w * scale), height: Math.round(h * scale) };
  }
  if (file.endsWith('.png')) return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  // JPEG: walk the segments until the frame header.
  let i = 2;
  while (i < b.length) {
    const marker = b[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { width: b.readUInt16BE(i + 7), height: b.readUInt16BE(i + 5) };
    }
    i += 2 + b.readUInt16BE(i + 2);
  }
  throw new Error(`Cannot read the size of ${file}`);
}
