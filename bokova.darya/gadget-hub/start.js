import process from 'node:process';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {dirname, resolve, extname, sep} from 'node:path';
import {createApi} from './backend/server.js';

const host = '127.0.0.1';
const port = Number(process.env.FRONTEND_PORT || 3000);
const apiPort = Number(process.env.BACKEND_PORT || 8080);
const root = resolve(dirname(fileURLToPath(import.meta.url)), 'frontend');
const types = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.jpg': 'image/jpeg',
};

const api = await createApi();
const frontend = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/')) {
      const upstream = http.request(
        {
          hostname: host,
          port: apiPort,
          path: url.pathname.slice(4) + url.search,
          method: req.method,
          headers: req.headers,
        },
        (response) => {
          res.writeHead(response.statusCode, response.headers);
          response.pipe(res);
        },
      );
      upstream.on('error', () => {
        res.writeHead(502);
        res.end();
      });
      req.pipe(upstream);
      return;
    }
    const pathname = decodeURIComponent(url.pathname);
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405);
      res.end();
      return;
    }
    const file = resolve(
      root,
      `.${pathname === '/' ? '/index.html' : pathname}`,
    );
    const allowed =
      file === resolve(root, 'index.html') ||
      ['assets', 'build'].some((folder) =>
        file.startsWith(resolve(root, folder) + sep),
      );
    if (!allowed) {
      throw new Error('not found');
    }
    const data = await readFile(file);
    res.writeHead(200, {
      'Content-Type': types[extname(file)] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch {
    res.writeHead(404);
    res.end();
  }
});

for (const server of [api, frontend]) {
  server.on('error', (e) => {
    console.error('Ошибка запуска:', e.message);
    process.exit(1);
  });
}
api.listen(apiPort, host, () => {
  frontend.listen(port, host, () =>
    process.stdout.write(
      `Gadget Hub: http://localhost:${port}\nREST API: http://localhost:${apiPort}\n`,
    ),
  );
});
