import express from 'express';
import cookieParser from 'cookie-parser';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const PORT = Number(process.env.PORT) || 8080;
const SESSION_COOKIE = 'gh_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const FRONTEND_ORIGINS = new Set([
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]);

const sessions = new Map();
const app = express();

app.disable('x-powered-by');
app.use(express.json({limit: '100kb'}));
app.use(cookieParser());

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && FRONTEND_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Vary', 'Origin');
  }
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  return next();
});

async function readJson(fileName, fallback) {
  try {
    const raw = await fs.readFile(path.join(DATA_DIR, fileName), 'utf8');
    return JSON.parse(raw);
  } catch (error) {
    if (error.code === 'ENOENT') {
      return fallback;
    }
    throw error;
  }
}

async function writeJson(fileName, value) {
  const file = path.join(DATA_DIR, fileName);
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  await fs.rename(tmp, file);
}

function sendError(res, status, code, message, fields) {
  return res.status(status).json({
    error: {
      code,
      message,
      ...(fields ? {fields} : {}),
    },
  });
}

function getSession(req) {
  const token = req.cookies?.[SESSION_COOKIE];
  if (!token) {
    return null;
  }
  const session = sessions.get(token);
  if (!session) {
    return null;
  }
  if (session.expiresAt < Date.now()) {
    sessions.delete(token);
    return null;
  }
  return {token, ...session};
}

function requireAuth(req, res, next) {
  const session = getSession(req);
  if (!session) {
    return sendError(res, 401, 'unauthorized', 'Требуется авторизация');
  }
  req.user = {username: session.username};
  return next();
}

function verifyPassword(password, user) {
  const actual = crypto.scryptSync(password, user.salt, 64);
  const expected = Buffer.from(user.hash, 'hex');
  return (
    actual.length === expected.length &&
    crypto.timingSafeEqual(actual, expected)
  );
}

function normalizeList(value) {
  if (!value) {
    return [];
  }
  const values = Array.isArray(value) ? value : [value];
  return values
    .flatMap((entry) => String(entry).split(','))
    .map((entry) => entry.trim())
    .filter(Boolean);
}

const CATEGORY_ORDER = [
  'Смартфоны',
  'Умные часы',
  'Фитнес-браслеты',
  'Портативная акустика',
  'Наушники',
  'Очки виртуальной реальности',
  'Электротранспорт',
  'Умный дом',
  'Экшн-камеры',
  'Аксессуары',
  'Здоровье',
];

const COLOR_ORDER = [
  'Красный',
  'Оранжевый',
  'Желтый',
  'Зеленый',
  'Голубой',
  'Синий',
  'Фиолетовый',
  'Розовый',
  'Белый',
  'Черный',
  'Серый',
  'Бежевый',
];

function buildFacets(goods) {
  const categories = new Set(goods.map((item) => item.category));
  const colors = new Set(goods.map((item) => item.color));
  const prices = goods.map((item) => item.price);
  return {
    categories: [
      ...CATEGORY_ORDER.filter((category) => categories.has(category)),
      ...[...categories].filter(
        (category) => !CATEGORY_ORDER.includes(category),
      ),
    ],
    colors: [
      ...COLOR_ORDER.filter((color) => colors.has(color)),
      ...[...colors].filter((color) => !COLOR_ORDER.includes(color)),
    ],
    minPrice: Math.min(...prices),
    maxPrice: Math.max(...prices),
  };
}

function sortGoods(goods, sort, order) {
  const direction = order === 'asc' ? 1 : -1;
  const sorted = [...goods];
  if (sort === 'price') {
    sorted.sort((a, b) => (a.price - b.price) * direction || a.id - b.id);
  } else if (sort === 'popular') {
    sorted.sort(
      (a, b) => (a.popularity - b.popularity) * direction || a.id - b.id,
    );
  } else {
    sorted.sort(
      (a, b) =>
        (new Date(a.releasedAt) - new Date(b.releasedAt)) * direction ||
        a.id - b.id,
    );
  }
  return sorted;
}

function parseMoney(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

app.get('/api/health', (req, res) => {
  res.json({status: 'ok'});
});

app.post('/api/login', async (req, res, next) => {
  try {
    const username = String(req.body?.username ?? '').trim();
    const password = String(req.body?.password ?? '');
    if (!username || !password) {
      return sendError(
        res,
        422,
        'validation_failed',
        'Заполните логин и пароль',
        {
          ...(!username ? {username: 'Заполните обязательное поле'} : {}),
          ...(!password ? {password: 'Заполните обязательное поле'} : {}),
        },
      );
    }
    const users = await readJson('users.json', []);
    const user = users.find((entry) => entry.username === username);
    if (!user || !verifyPassword(password, user)) {
      return sendError(
        res,
        401,
        'invalid_credentials',
        'Такого пользователя нет, возможно неправильный логин или пароль — проверьте данные',
      );
    }
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, {
      username: user.username,
      expiresAt: Date.now() + SESSION_TTL_MS,
    });
    res.cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_TTL_MS,
    });
    return res.json({user: {username: user.username}});
  } catch (error) {
    return next(error);
  }
});

app.post('/api/logout', (req, res) => {
  const token = req.cookies?.[SESSION_COOKIE];
  if (token) {
    sessions.delete(token);
  }
  res.clearCookie(SESSION_COOKIE, {path: '/'});
  res.json({ok: true});
});

app.get('/api/me', requireAuth, (req, res) => {
  res.json({user: req.user});
});

app.get('/api/showcase', async (req, res, next) => {
  try {
    const goods = await readJson('goods.json', []);
    const byPopularity = (a, b) => b.popularity - a.popularity || a.id - b.id;
    res.json({
      hits: goods.filter((item) => item.isHit).sort(byPopularity),
      new: goods
        .filter((item) => item.isNew)
        .sort(
          (a, b) =>
            new Date(b.releasedAt) - new Date(a.releasedAt) || a.id - b.id,
        ),
    });
  } catch (error) {
    next(error);
  }
});

app.get('/api/goods', async (req, res, next) => {
  try {
    const allGoods = await readJson('goods.json', []);
    const facets = buildFacets(allGoods);
    const categories = normalizeList(req.query.category);
    const colors = normalizeList(req.query.color);
    const priceMin = parseMoney(req.query.price_min, facets.minPrice);
    const priceMax = parseMoney(req.query.price_max, facets.maxPrice);

    let filtered = allGoods.filter((item) => {
      if (categories.length && !categories.includes(item.category)) {
        return false;
      }
      if (colors.length && !colors.includes(item.color)) {
        return false;
      }
      if (item.price < priceMin || item.price > priceMax) {
        return false;
      }
      return true;
    });

    const sort = ['new', 'popular', 'price'].includes(req.query.sort)
      ? req.query.sort
      : 'new';
    const order = req.query.order === 'asc' ? 'asc' : 'desc';
    filtered = sortGoods(filtered, sort, order);

    const pageSize = Math.min(
      Math.max(Number(req.query.page_size) || 9, 1),
      50,
    );
    const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const page = Math.min(Math.max(Number(req.query.page) || 1, 1), pages);
    const items = filtered.slice((page - 1) * pageSize, page * pageSize);

    res.json({
      items,
      total: filtered.length,
      page,
      pageSize,
      pages,
      facets,
    });
  } catch (error) {
    next(error);
  }
});

app.get('/api/goods/:id', async (req, res, next) => {
  try {
    const goods = await readJson('goods.json', []);
    const id = Number(req.params.id);
    const item = goods.find((good) => good.id === id);
    if (!item) {
      return sendError(res, 404, 'not_found', 'Товар не найден');
    }
    return res.json({item});
  } catch (error) {
    return next(error);
  }
});

app.get('/api/orders', requireAuth, async (req, res, next) => {
  try {
    const orders = await readJson('orders.json', []);
    const userOrders = orders
      .filter((order) => order.username === req.user.username)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({orders: userOrders});
  } catch (error) {
    next(error);
  }
});

const PAYMENT_METHODS = new Set(['card', 'cash']);

app.post('/api/orders', requireAuth, async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const fields = {};
    const phoneDigits = String(body.customer?.phone ?? '').replace(/\D/g, '');
    const email = String(body.customer?.email ?? '').trim();
    const method = body.delivery?.method === 'delivery' ? 'delivery' : 'pickup';
    const address = String(body.delivery?.address ?? '').trim();
    const payment = body.payment ? String(body.payment) : '';

    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      fields.phone = 'Введите корректный номер телефона';
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      fields.email = 'Введите корректный e-mail';
    }
    if (method === 'delivery' && address.length < 5) {
      fields.address = 'Введите адрес доставки';
    }
    if (payment && !PAYMENT_METHODS.has(payment)) {
      fields.payment = 'Выберите способ оплаты';
    }

    const rawItems = Array.isArray(body.items) ? body.items : [];
    const quantities = new Map();
    for (const entry of rawItems) {
      const id = Number(entry?.id);
      const quantity = Number(entry?.quantity);
      if (
        !Number.isInteger(id) ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 99
      ) {
        continue;
      }
      quantities.set(id, (quantities.get(id) ?? 0) + quantity);
    }
    if (quantities.size === 0) {
      fields.items = 'Добавьте хотя бы один товар';
    }

    if (Object.keys(fields).length) {
      return sendError(
        res,
        422,
        'validation_failed',
        'Проверьте данные заказа',
        fields,
      );
    }

    const goods = await readJson('goods.json', []);
    const orders = await readJson('orders.json', []);
    const items = [];
    let total = 0;

    for (const [id, quantity] of quantities) {
      const product = goods.find((entry) => entry.id === id);
      if (!product) {
        return sendError(
          res,
          422,
          'validation_failed',
          'Проверьте данные заказа',
          {items: `Товар с id ${id} не найден`},
        );
      }
      const lineTotal = product.price * quantity;
      total += lineTotal;
      items.push({
        id: product.id,
        name: product.name,
        price: product.price,
        quantity,
        lineTotal,
        image: product.image,
      });
    }

    const existingNumbers = new Set(orders.map((order) => order.number));
    let number;
    do {
      number = crypto.randomInt(100000, 1000000);
    } while (existingNumbers.has(number));

    const order = {
      number,
      username: req.user.username,
      createdAt: new Date().toISOString(),
      items,
      total,
      customer: {phone: String(body.customer.phone).trim(), email},
      delivery: {method, address: method === 'delivery' ? address : ''},
      payment: payment || null,
      packaging: Boolean(body.packaging),
    };

    orders.push(order);
    await writeJson('orders.json', orders);
    return res.status(201).json({order});
  } catch (error) {
    return next(error);
  }
});

app.use((req, res) => {
  sendError(res, 404, 'not_found', 'Маршрут не найден');
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }
  console.error(error);
  return sendError(res, 500, 'internal_error', 'Внутренняя ошибка сервера');
});

app.listen(PORT, () => {
  process.stdout.write(`Gadget Hub API: http://localhost:${PORT}\n`);
});
