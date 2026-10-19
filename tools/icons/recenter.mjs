// Re-centres every icon under src/assets/gen in place (no scaling, same canvas, lossless WebP).
// Usage: node tools/icons/recenter.mjs [--dry-run] [--verify] [--sheets <dir>]
//  --dry-run : measure and report only.  --verify : encode + compare in memory, write nothing.
//  default   : verify every file first, abort if any fails, then write.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const args = process.argv.slice(2);
const dry = args.includes('--dry-run'), verifyOnly = args.includes('--verify');
const sheetsDir = args.includes('--sheets') ? args[args.indexOf('--sheets') + 1] : null;
const root = path.resolve('src/assets/gen');
const files = [];
const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(webp|png)$/i.test(e.name)) files.push(p); } };
walk(root);
files.sort();

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
await page.route('https://icons.test/**', r => r.fulfill({ contentType: 'text/html', body: '<html><body></body></html>' }));
await page.goto('https://icons.test/');
await page.evaluate(() => {
  const b64ToBytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const bytesToB64 = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const decode = async (bytes, type) => {
    const dec = new ImageDecoder({ data: bytes, type, premultiplyAlpha: 'none' });
    const { image } = await dec.decode();
    const w = image.displayWidth, h = image.displayHeight;
    const buf = new Uint8ClampedArray(w * h * 4);
    await image.copyTo(buf, { format: 'RGBA' });
    image.close(); dec.close();
    return { w, h, buf };
  };
  const bbox = (buf, w, h, th) => {
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (buf[(y * w + x) * 4 + 3] > th) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return x1 < 0 ? null : { x0, y0, x1, y1 };
  };
  const encode = async (buf, w, h, mime) => {
    const c = new OffscreenCanvas(w, h);
    c.getContext('2d').putImageData(new ImageData(buf, w, h), 0, 0);
    const blob = await c.convertToBlob({ type: mime, quality: 1 });
    return new Uint8Array(await blob.arrayBuffer());
  };
  window.proc = async (b64, mime, doVerify) => {
    const src = b64ToBytes(b64);
    const { w, h, buf } = await decode(src, mime);
    const b0 = bbox(buf, w, h, 0), b16 = bbox(buf, w, h, 16);
    if (!b0) return { w, h, empty: true };
    const off = b => b ? { dx: (b.x0 + b.x1 + 1) / 2 - w / 2, dy: (b.y0 + b.y1 + 1) / 2 - h / 2 } : { dx: 0, dy: 0 };
    const o0 = off(b0), o16 = off(b16);
    const sx = Math.round(-o0.dx), sy = Math.round(-o0.dy);
    const res = { w, h, o0, o16, sx, sy, oldBytes: src.length };
    if (Math.abs(sx) <= 1 && Math.abs(sy) <= 1) { res.skipped = true; return res; }
    const out = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const nx = x + sx, ny = y + sy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const i = (y * w + x) * 4, j = (ny * w + nx) * 4;
      out[j] = buf[i]; out[j + 1] = buf[i + 1]; out[j + 2] = buf[i + 2]; out[j + 3] = buf[i + 3];
    }
    const enc = await encode(out, w, h, mime);
    res.newBytes = enc.length; res.newB64 = bytesToB64(enc);
    if (doVerify) {
      const d = await decode(enc, mime);
      let alphaBad = 0, rgbBad = 0, semiMax = 0, semi = 0;
      if (d.w !== w || d.h !== h) alphaBad = -1;
      else for (let i = 0; i < w * h * 4; i += 4) {
        const a = out[i + 3];
        if (d.buf[i + 3] !== a) { alphaBad++; continue; }
        if (a === 0) continue;
        const m = Math.max(Math.abs(d.buf[i] - out[i]), Math.abs(d.buf[i + 1] - out[i + 1]), Math.abs(d.buf[i + 2] - out[i + 2]));
        if (a === 255) { if (m) rgbBad++; } else { semi++; if (m > semiMax) semiMax = m; }
      }
      res.v = { alphaBad, rgbBad, semiMax, semi };
    }
    return res;
  };
  window.sheet = async (items, cell, cols) => {
    const rows = Math.ceil(items.length / cols), c = document.createElement('canvas');
    c.width = cols * cell; c.height = rows * cell; const g = c.getContext('2d');
    for (let k = 0; k < items.length; k++) {
      const x = (k % cols) * cell, y = Math.floor(k / cols) * cell;
      for (let yy = 0; yy < cell; yy += 8) for (let xx = 0; xx < cell; xx += 8) { g.fillStyle = ((xx + yy) / 8) % 2 ? '#888' : '#aaa'; g.fillRect(x + xx, y + yy, 8, 8); }
      const bm = await createImageBitmap(new Blob([b64ToBytes(items[k].b64)], { type: items[k].mime }));
      g.drawImage(bm, x, y, cell, cell);
      g.strokeStyle = 'rgba(255,0,0,0.7)'; g.lineWidth = 1; g.beginPath();
      g.moveTo(x + cell / 2 + .5, y); g.lineTo(x + cell / 2 + .5, y + cell); g.moveTo(x, y + cell / 2 + .5); g.lineTo(x + cell, y + cell / 2 + .5); g.stroke();
    }
    return c.toDataURL('image/png').split(',')[1];
  };
});

const results = [];
let bad = 0;
for (const f of files) {
  const rel = path.relative(root, f).replace(/\\/g, '/');
  const mime = /\.png$/i.test(f) ? 'image/png' : 'image/webp';
  const b64 = fs.readFileSync(f).toString('base64');
  const r = await page.evaluate(([b, m, v]) => window.proc(b, m, v), [b64, mime, !dry]);
  r.rel = rel; r.f = f; r.mime = mime; r.b64 = b64;
  if (r.v && (r.v.alphaBad || r.v.rgbBad || r.v.semiMax > 1)) { bad++; console.log('VERIFY FAIL', rel, JSON.stringify(r.v)); }
  results.push(r);
}
const med = a => a.length ? a.sort((x, y) => x - y)[Math.floor(a.length / 2)] : 0;
const folders = [...new Set(results.map(r => r.rel.split('/')[0]))];
const pct = (r, k) => Math.hypot(r[k].dx, r[k].dy) / r.w * 100;
for (const d of folders) {
  const rs = results.filter(r => r.rel.startsWith(d + '/') && r.o0);
  const chg = rs.filter(r => !r.skipped);
  console.log(`${d}: n=${rs.length} to-shift=${chg.length} median offset a>0 ${med(rs.map(r => pct(r, 'o0'))).toFixed(2)}% a>16 ${med(rs.map(r => pct(r, 'o16'))).toFixed(2)}%`);
}
const ch = results.filter(r => r.o0 && !r.skipped);
const maxSemi = Math.max(0, ...ch.map(r => r.v?.semiMax ?? 0));
const before = ch.reduce((s, r) => s + r.oldBytes, 0), after = ch.reduce((s, r) => s + (r.newBytes ?? 0), 0);
console.log(`files=${results.length} changed=${ch.length} empty=${results.filter(r => r.empty).length} bytes before(changed)=${before} after=${after}`);
if (!dry) console.log(`verify: failures=${bad} max RGB delta on semi-transparent=${maxSemi} alphaBad=${ch.reduce((s, r) => s + (r.v?.alphaBad || 0), 0)} rgbBad(a=255)=${ch.reduce((s, r) => s + (r.v?.rgbBad || 0), 0)}`);

if (sheetsDir) {
  fs.mkdirSync(sheetsDir, { recursive: true });
  for (const tag of ['before', 'after']) for (const d of folders) {
    const items = results.filter(r => r.rel.startsWith(d + '/')).map(r => ({ mime: r.mime, b64: tag === 'after' && r.newB64 ? r.newB64 : r.b64 }));
    const png = await page.evaluate(([i, c, n]) => window.sheet(i, c, n), [items, 96, 16]);
    fs.writeFileSync(path.join(sheetsDir, `${d}-${tag}.png`), Buffer.from(png, 'base64'));
  }
  console.log('sheets written to', sheetsDir);
}
await browser.close();
if (bad) { console.log('ABORT: verification failed, nothing written'); process.exit(1); }
if (!dry && !verifyOnly) {
  for (const r of ch) fs.writeFileSync(r.f, Buffer.from(r.newB64, 'base64'));
  console.log('written', ch.length);
}
