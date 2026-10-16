// Tiny static server for a built dist folder (no deps). SPA fallback to index.html.
// usage: node tools/audit/serve.mjs [--dir tools/audit/out/dist] [--port N]   (default: free port, printed as "SERVING http://127.0.0.1:<port>/")
// Or import { startServer } and call it from a driver (returns { url, close }).
import http from 'node:http';
import net from 'node:net';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, resolve, normalize, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.map': 'application/json', '.txt': 'text/plain',
};

export const freePort = () => new Promise((res, rej) => {
  const s = net.createServer();
  s.on('error', rej);
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); });
});

export async function startServer({ dir = join(root, 'tools/audit/out/dist'), port = 0 } = {}) {
  const base = resolve(dir);
  const p = port || await freePort();
  const server = http.createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      let file = normalize(join(base, pathname));
      if (file !== base && !file.startsWith(base + sep)) { res.writeHead(403).end('forbidden'); return; }
      let st = await stat(file).catch(() => null);
      if (st?.isDirectory()) { file = join(file, 'index.html'); st = await stat(file).catch(() => null); }
      // Missing file with an extension = real 404 (so missing art shows up as such); anything else = SPA route.
      if (!st) {
        if (extname(pathname)) { res.writeHead(404).end('not found'); return; }
        file = join(base, 'index.html');
      }
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(body);
    } catch (e) { res.writeHead(500).end(String(e)); }
  });
  await new Promise((r, j) => { server.once('error', j); server.listen(p, '127.0.0.1', r); });
  return { url: `http://127.0.0.1:${p}/`, port: p, close: () => new Promise((r) => { server.closeAllConnections?.(); server.close(() => r()); }) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const val = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
  const { url } = await startServer({ dir: resolve(val('--dir', join(root, 'tools/audit/out/dist'))), port: Number(val('--port', 0)) });
  console.log(`SERVING ${url}`);
}
