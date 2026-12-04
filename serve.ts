// Local static hosting for the unbundled game; Node's standard library is enough.
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const gameRoot = fileURLToPath(new URL('./game/', import.meta.url));
const portFlag = process.argv.indexOf('--port');
const port = portFlag >= 0 ? Number(process.argv[portFlag + 1]) : 8080;
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
};
const base = resolve(gameRoot);
createServer((request, response) => {
  let file: string;
  try {
    let path = decodeURIComponent(new URL(request.url || '/', 'http://127.0.0.1').pathname);
    if (path.endsWith('/')) path += 'index.html';
    file = resolve(base, '.' + path);
    if (!file.startsWith(base + sep)) { response.writeHead(403).end('Outside game root'); return; }
    const info = statSync(file);
    if (!info.isFile()) { response.writeHead(404).end('No file here'); return; }
    response.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream',
      'Content-Length': info.size, 'Cache-Control': 'no-store' });
    createReadStream(file).pipe(response);
  } catch {
    response.writeHead(404).end('No file here');
  }
}).listen(port, '127.0.0.1', () => console.log(`Starlight Survey: http://127.0.0.1:${port}`));
