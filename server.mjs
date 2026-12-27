// เสิร์ฟไฟล์นิ่งของเอนจิ้น   node server.mjs [port] [dir]
import http from 'http'; import fs from 'fs'; import path from 'path'; import zlib from 'zlib';
const PORT = +process.argv[2] || 8964, ROOT = path.resolve(process.argv[3] || 'dist'), HOST = process.env.HOST || '127.0.0.1', Z = new Map();
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', wasm: 'application/wasm', css: 'text/css; charset=utf-8', json: 'application/json', glb: 'model/gltf-binary', woff2: 'font/woff2' };
const S = http.createServer((q, r) => {
  try {
    const u = new URL(q.url, 'http://x'); let p = decodeURIComponent(u.pathname); if (p === '/healthz') return r.end('ok'); if (!['GET', 'HEAD'].includes(q.method)) { r.writeHead(405); return r.end(); } if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p); if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end('404'); }
    const e = f.split('.').pop(), m = fs.statSync(f).mtimeMs, gz = /gzip/.test(q.headers['accept-encoding'] || '') && e !== 'woff2', k = f + m + gz, h = { 'content-type': T[e] || 'application/octet-stream', 'cache-control': u.searchParams.has('v') ? 'public,max-age=31536000,immutable' : 'no-cache', 'x-content-type-options': 'nosniff', vary: 'accept-encoding' };
    let b = Z.get(k); if (!b) { b = fs.readFileSync(f); if (gz) b = zlib.gzipSync(b, { level: 9 }); if (Z.size > 60) Z.clear(); Z.set(k, b); } if (gz) h['content-encoding'] = 'gzip'; h['content-length'] = b.length; r.writeHead(200, h); r.end(q.method === 'HEAD' ? undefined : b);
  } catch { r.writeHead(400); r.end(); }
});
for (const k of ['SIGTERM', 'SIGINT']) process.on(k, () => { process.exit(0); });
S.listen(PORT, HOST, () => console.log('naka', HOST, PORT));
