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
  if (file.endsWith('.webp')) {
    const kind = b.toString('latin1', 12, 16);
    if (kind === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    if (kind === 'VP8L') return { width: (b.readUInt32LE(21) & 0x3fff) + 1, height: ((b.readUInt32LE(21) >> 14) & 0x3fff) + 1 };
    if (kind === 'VP8X') return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 };
  }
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
