import process from 'node:process';
import {Buffer} from 'node:buffer';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes} from 'node:crypto';
import {readFile, mkdir, rename, writeFile} from 'node:fs/promises';

const directory = path.dirname(fileURLToPath(import.meta.url));
const dataDirectory = process.env.DATA_DIR || path.join(directory, 'data');
const orderFile = path.join(dataDirectory, 'orders.json');
const username = process.env.SHOP_USER || 'student';
const password = process.env.SHOP_PASSWORD || 'gadget2024';
const sessions = new Map();
const sessionTTL = 12 * 60 * 60 * 1000;
let pending = Promise.resolve();

function fail(status, message) {
  throw Object.assign(new Error(message), {status});
}

async function bodyOf(request) {
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') {
    fail(415, 'Требуется JSON.');
  }
  let length = 0;
  const chunks = [];
  for await (const chunk of request) {
    length += chunk.length;
    if (length > 65536) {
      fail(413, 'Слишком большой запрос.');
    }
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString());
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return value;
    }
  } catch {
    /* Общая ошибка формата ниже. */
  }
  fail(400, 'Некорректный JSON.');
}

async function orders() {
  try {
    return JSON.parse(await readFile(orderFile, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') {
      return [];
    }
    throw error;
  }
}

function prepareOrder(body, goods) {
  const clean = (key, max) => {
    const value = body[key] ?? '';
    if (typeof value !== 'string' || value.length > max) {
      fail(422, 'Проверьте поля заказа.');
    }
    return value.trim();
  };
  const phone = clean('phone', 40);
  const email = clean('email', 254);
  const {delivery, payment, packaging, requestId} = body;
  const address = delivery === 'delivery' ? clean('address', 500) : '';
  if (
    !/^[+\d\s()-]+$/.test(phone) ||
    !/^\d{7,15}$/.test(phone.replace(/\D/g, ''))
  ) {
    fail(422, 'Проверьте номер телефона.');
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fail(422, 'Проверьте e-mail.');
  }
  if (
    !['delivery', 'pickup'].includes(delivery) ||
    (delivery === 'delivery' && !address)
  ) {
    fail(422, 'Проверьте способ получения и адрес.');
  }
  if (!['card', 'cash'].includes(payment) || typeof packaging !== 'boolean') {
    fail(422, 'Проверьте параметры оплаты и упаковки.');
  }
  if (
    typeof requestId !== 'string' ||
    !/^[a-zA-Z0-9-]{16,80}$/.test(requestId)
  ) {
    fail(422, 'Некорректный идентификатор отправки.');
  }
  if (
    !Array.isArray(body.items) ||
    !body.items.length ||
    body.items.length > goods.length
  ) {
    fail(422, 'Проверьте состав корзины.');
  }
  const used = new Set();
  const items = body.items.map((line) => {
    const product = goods.find((p) => p.id === line?.id);
    if (
      !product ||
      used.has(line.id) ||
      !Number.isInteger(line.quantity) ||
      line.quantity < 1 ||
      line.quantity > 20
    ) {
      fail(422, 'Некорректный товар или количество.');
    }
    used.add(line.id);
    return {
      id: product.id,
      name: product.name,
      price: product.price,
      quantity: line.quantity,
    };
  });
  return {
    requestId,
    phone,
    email,
    delivery,
    address,
    payment,
    packaging,
    items,
    quantity: items.reduce((sum, item) => sum + item.quantity, 0),
    total: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
  };
}

function storeOrder(user, order) {
  // Чтение и замена файла образуют одну операцию даже при одновременных запросах.
  const task = pending.then(async () => {
    const all = await orders();
    const previous = all.find(
      (o) => o.user === user && o.requestId === order.requestId,
    );
    if (previous) {
      return previous;
    }
    const saved = {
      id: (all.at(-1)?.id || 0) + 1,
      date: new Date().toISOString(),
      user,
      ...order,
    };
    await mkdir(dataDirectory, {recursive: true});
    await writeFile(
      `${orderFile}.tmp`,
      JSON.stringify([...all, saved], null, 2),
      'utf8',
    );
    await rename(`${orderFile}.tmp`, orderFile);
    return saved;
  });
  pending = task.catch(() => {});
  return task;
}

export async function createApi() {
  const goods = JSON.parse(
    await readFile(path.join(directory, 'goods.json'), 'utf8'),
  );
  return http.createServer(async (req, res) => {
    const send = (status, data, headers = {}) => {
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        ...headers,
      });
      res.end(JSON.stringify(data));
    };
    try {
      const pathname = new URL(req.url, 'http://localhost').pathname;
      const route = `${req.method} ${pathname}`;
      const token = (req.headers.cookie || '')
        .split(';')
        .map((c) => c.trim())
        .find((c) => c.startsWith('gh_session='))
        ?.slice(11);
      const session = sessions.get(token);
      const user =
        session && session.expires > Date.now() ? session.user : null;
      if (route === 'GET /featured') {
        return send(
          200,
          goods.filter((p) => p.is_hit || p.is_new),
        );
      }
      if (route === 'GET /session') {
        return send(200, {user});
      }
      if (route === 'POST /login') {
        const credentials = await bodyOf(req);
        if (
          credentials.username !== username ||
          credentials.password !== password
        ) {
          fail(
            401,
            'Такого пользователя нет, возможно, неправильный логин или пароль. Проверьте данные.',
          );
        }
        for (const [key, s] of sessions) {
          if (s.expires <= Date.now()) {
            sessions.delete(key);
          }
        }
        const key = randomBytes(32).toString('hex');
        sessions.set(key, {user: username, expires: Date.now() + sessionTTL});
        return send(
          200,
          {user: username},
          {
            'Set-Cookie': `gh_session=${key}; Path=/; HttpOnly; SameSite=Strict; Max-Age=43200`,
          },
        );
      }
      if (!user) {
        fail(401, 'Войдите в аккаунт.');
      }
      if (route === 'POST /logout') {
        sessions.delete(token);
        return send(
          200,
          {ok: true},
          {
            'Set-Cookie':
              'gh_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0',
          },
        );
      }
      if (route === 'GET /goods') {
        return send(200, goods);
      }
      if (route === 'GET /orders') {
        return send(
          200,
          (await orders()).filter((o) => o.user === user).reverse(),
        );
      }
      if (route === 'POST /orders') {
        return send(
          201,
          await storeOrder(user, prepareOrder(await bodyOf(req), goods)),
        );
      }
      fail(404, 'Страница не найдена.');
    } catch (error) {
      if (!error.status) {
        console.error(error);
      }
      send(error.status || 500, {
        detail: error.status
          ? error.message
          : 'Не удалось обработать запрос. Попробуйте ещё раз.',
      });
    }
  });
}
