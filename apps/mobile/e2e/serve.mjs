// Tiny static server with SPA fallback for the `expo export -p web` output (dist/).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.ttf': 'font/ttf', '.svg': 'image/svg+xml' };

export const serve = (root, port) =>
  new Promise((resolve) => {
    const server = createServer(async (req, res) => {
      const path = normalize(decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
      const tryRead = (p) => readFile(join(root, p)).then((b) => [p, b], () => null);
      const hit = (await tryRead(path)) ?? (extname(path) ? null : await tryRead('index.html'));
      if (!hit) { res.writeHead(404).end('not found'); return; }
      res.writeHead(200, { 'content-type': MIME[extname(hit[0])] ?? 'application/octet-stream' }).end(hit[1]);
    });
    server.listen(port, () => resolve(server));
  });
