import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {Buffer} from 'node:buffer';
import {fileURLToPath} from 'node:url';
import {goods} from './goods.mjs';
import {orderStore, RequestError} from './orders.mjs';

async function readBody(req) {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
    throw new RequestError(415, 'Ожидается JSON.');
  }
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > 32768) {
      throw new RequestError(413, 'Слишком большой запрос.');
    }
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString());
    if (body && typeof body === 'object' && !Array.isArray(body)) {
      return body;
    }
  } catch {
    /* Некорректный JSON обрабатывается так же, как неверная структура. */
  }
  throw new RequestError(400, 'Неверный формат запроса.');
}

export function apiServer(
  file = fileURLToPath(new URL('./data/orders.json', import.meta.url)),
) {
  const orders = orderStore(file);
  const sessions = new Map();
  return createServer(async (req, res) => {
    const reply = (status, data) => {
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(JSON.stringify(data));
    };
    try {
      const origin = req.headers.origin;
      if (origin) {
        if (
          !['http://127.0.0.1:3000', 'http://localhost:3000'].includes(origin)
        ) {
          throw new RequestError(403, 'Недоступный источник запроса.');
        }
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Vary', 'Origin');
      }
      if (req.method === 'OPTIONS') {
        res.writeHead(204, {
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        });
        res.end();
        return;
      }
      const token = req.headers.cookie?.match(
        /(?:^|;\s*)hub_session=([^;]+)/,
      )?.[1];
      const now = Date.now();
      for (const [key, deadline] of sessions) {
        if (deadline <= now) {
          sessions.delete(key);
        }
      }
      const user = sessions.has(token) ? 'student' : null;
      const route = `${req.method} ${req.url}`;
      if (route === 'GET /goods') {
        return reply(200, goods);
      }
      if (route === 'GET /session') {
        return reply(200, {user});
      }
      if (route === 'POST /login') {
        const body = await readBody(req);
        if (body.login !== 'student' || body.password !== 'gadget12') {
          throw new RequestError(
            401,
            'Такого пользователя нет. Возможно, неправильный логин или пароль — проверьте данные.',
          );
        }
        const key = randomUUID();
        sessions.delete(token);
        sessions.set(key, now + 86400000);
        res.setHeader(
          'Set-Cookie',
          `hub_session=${key}; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400`,
        );
        return reply(200, {user: 'student'});
      }
      if (!user) {
        throw new RequestError(401, 'Войдите в аккаунт.');
      }
      if (route === 'POST /logout') {
        sessions.delete(token);
        res.setHeader(
          'Set-Cookie',
          'hub_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0',
        );
        return reply(200, {user: null});
      }
      if (route === 'GET /orders') {
        return reply(200, await orders.list(user));
      }
      if (route === 'POST /orders') {
        return reply(201, await orders.create(user, await readBody(req)));
      }
      throw new RequestError(404, 'Ресурс не найден.');
    } catch (error) {
      if (!(error instanceof RequestError)) {
        console.error(error);
      }
      reply(
        error.status || 500,
        error instanceof RequestError
          ? {message: error.message}
          : {message: 'Не удалось выполнить запрос. Повторите позже.'},
      );
    }
  });
}
