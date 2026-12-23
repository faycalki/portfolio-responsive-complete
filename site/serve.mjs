// A small local server. Run: npm run serve, or npm run serve -- --base /preview/
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.mp4': 'video/mp4', '.xml': 'application/xml', '.txt': 'text/plain' };

export function serve({ dir, base = '/', port = 0 }) {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const send = (code, file) => {
      res.writeHead(code, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    };
    if (!p.startsWith(base)) { res.writeHead(404); res.end(); return; }
    p = p.slice(base.length);
    let file = path.join(dir, p);
    if (!file.startsWith(path.resolve(dir))) { res.writeHead(403); res.end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
      if (p && !p.endsWith('/')) { res.writeHead(301, { location: `${base}${p}/` }); res.end(); return; }
      file = path.join(file, 'index.html');
    }
    if (fs.existsSync(file)) send(200, file);
    else send(404, path.join(dir, '404.html'));
  });
  return new Promise((ok) => { server.listen(port, '127.0.0.1', () => ok({ server, url: `http://127.0.0.1:${server.address().port}${base}` })); });
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
  const { url } = await serve({ dir: path.resolve(new URL('../', import.meta.url).pathname), base: arg('--base', '/'), port: Number(arg('--port', 8000)) });
  console.log(`Open ${url}`);
}
