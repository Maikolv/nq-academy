// Dibuja el logotipo de NQ Academy en todos los tamaños que piden los accesos directos (teléfono y PC).
// Sin dependencias: rasteriza las mismas formas de assets/logo.svg y escribe PNG e ICO. Uso: node scripts/icons.mjs
import fs from 'node:fs';
import zlib from 'node:zlib';

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const BLACK = hex('#000000'), EDGE = hex('#7a4c0c'), RED = hex('#ff4b45'), GREEN = hex('#35e06f'), AMBER = hex('#ff9e1b');
const rr = (x, y, x0, y0, x1, y1, r) => { // dentro de un rectángulo de esquinas redondeadas
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = x < x0 + r ? x0 + r : x > x1 - r ? x1 - r : x, cy = y < y0 + r ? y0 + r : y > y1 - r ? y1 - r : y;
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
};
const CHEVRON = [[38.475, 14.525], [55.95, 32], [38.475, 49.475], [33.525, 44.525], [46.05, 32], [33.525, 19.475]]; // trazo de 7 con unión en inglete
const inPoly = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const RECTS = [[11, 14, 22, RED], [11, 23, 14, RED], [11, 35, 18, GREEN], [11, 44, 22, GREEN]];
// Color del logotipo en un punto de su lienzo de 64 × 64; null fuera de la tecla.
export function logoAt(x, y) {
  if (!rr(x, y, 0, 0, 64, 64, 12)) return null;
  if (inPoly(x, y, CHEVRON)) return AMBER;
  for (const [rx, ry, w, col] of RECTS) if (x >= rx && x <= rx + w && y >= ry && y <= ry + 6) return col;
  return rr(x, y, 3, 3, 61, 61, 9) ? BLACK : EDGE;
}
// size: lado en píxeles. scale: cuánto ocupa el logotipo (1 = todo). full: fondo negro hasta el borde (iOS y máscaras de Android).
export function draw(size, { scale = 1, full = false } = {}) {
  const px = Buffer.alloc(size * size * 4), S = 4, k = 64 / (size * scale), off = (64 - 64 / scale) / 2;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let sj = 0; sj < S; sj++) for (let si = 0; si < S; si++) {
      const c = logoAt((i + (si + 0.5) / S) * k + off, (j + (sj + 0.5) / S) * k + off) || (full ? BLACK : null);
      if (c) { r += c[0]; g += c[1]; b += c[2]; a++; }
    }
    const o = (j * size + i) * 4;
    if (a) { px[o] = Math.round(r / a); px[o + 1] = Math.round(g / a); px[o + 2] = Math.round(b / a); px[o + 3] = Math.round(a * 255 / (S * S)); }
  }
  return px;
}
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = b => { let c = 0xffffffff; for (const v of b) c = CRC[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4), body = Buffer.concat([Buffer.from(type), data]), sum = Buffer.alloc(4); len.writeUInt32BE(data.length); sum.writeUInt32BE(crc(body)); return Buffer.concat([len, body, sum]); };
export function png(size, opts) {
  const px = draw(size, opts), raw = Buffer.alloc((size * 4 + 1) * size), head = Buffer.alloc(13);
  for (let j = 0; j < size; j++) px.copy(raw, j * (size * 4 + 1) + 1, j * size * 4, (j + 1) * size * 4);
  head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head[8] = 8; head[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
// ICO con varias imágenes PNG dentro (lo leen Windows, Chrome, Edge, Firefox y Safari).
export function ico(sizes) {
  const imgs = sizes.map(s => png(s)), head = Buffer.alloc(6 + 16 * sizes.length); let at = head.length;
  head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
  sizes.forEach((s, i) => { const o = 6 + 16 * i; head[o] = s % 256; head[o + 1] = s % 256; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(imgs[i].length, o + 8); head.writeUInt32LE(at, o + 12); at += imgs[i].length; });
  return Buffer.concat([head, ...imgs]);
}
export const ICONS = { 'icon-192.png': [192], 'icon-512.png': [512], 'icon-maskable-192.png': [192, { scale: 0.72, full: true }], 'icon-maskable-512.png': [512, { scale: 0.72, full: true }], 'apple-touch-icon.png': [180, { scale: 0.86, full: true }], 'favicon-32.png': [32], 'favicon-48.png': [48], 'icon-96.png': [96] };

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  for (const [name, [size, opts]] of Object.entries(ICONS)) fs.writeFileSync('assets/' + name, png(size, opts));
  fs.writeFileSync('assets/favicon.ico', ico([16, 32, 48]));
  console.log('ok', Object.keys(ICONS).length + 1, 'iconos');
}
