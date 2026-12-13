import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
import process from 'node:process';
import {apiServer} from './backend/server.mjs';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
};
const frontend = createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  const file = path === '/' ? 'index.html' : path.slice(1);
  if (
    req.method !== 'GET' ||
    !/^(?:[a-z\d-]+\/)*[a-z\d-]+\.[a-z]+$/i.test(file) ||
    !types[extname(file)]
  ) {
    res.writeHead(404).end();
    return;
  }
  try {
    const bytes = await readFile(
      new URL(`./frontend/${file}`, import.meta.url),
    );
    res.writeHead(200, {'Content-Type': types[extname(file)]}).end(bytes);
  } catch {
    res.writeHead(404).end();
  }
});
const backend = apiServer(process.env.GADGET_ORDERS_FILE);
for (const [server, port] of [
  [frontend, 3000],
  [backend, 8080],
]) {
  server.on('error', (error) => {
    console.error(
      `Не удалось запустить сервер на порту ${port}: ${error.message}`,
    );
    process.exit(1);
  });
  server.listen(port, '127.0.0.1', () =>
    process.stdout.write(`http://127.0.0.1:${port}\n`),
  );
}
