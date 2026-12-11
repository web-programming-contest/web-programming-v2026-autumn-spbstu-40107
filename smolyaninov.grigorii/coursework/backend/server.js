import process from 'node:process';
import express from 'express';
import {randomUUID} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const app = express();
const productsPath = fileURLToPath(
  new URL('./data/products.json', import.meta.url),
);
const ordersPath = fileURLToPath(
  new URL('./data/orders.json', import.meta.url),
);
const sessions = new Set();
const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'));
let orderWrites = Promise.resolve();

app.use((req, res, next) => {
  res.set('Access-Control-Allow-Origin', 'http://localhost:3000');
  res.set('Access-Control-Allow-Credentials', 'true');
  res.set('Access-Control-Allow-Headers', 'Content-Type');
  res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});
app.use(express.json());

function sessionId(req) {
  return req.headers.cookie
    ?.split('; ')
    .find((part) => part.startsWith('session='))
    ?.slice(8);
}
function requireLogin(req, res, next) {
  if (!sessions.has(sessionId(req))) {
    return res.status(401).json({error: 'Войдите в систему'});
  }
  next();
}

app.post('/login', (req, res) => {
  if (req.body.username !== 'student' || req.body.password !== 'student123') {
    return res.status(401).json({
      error:
        'Такого пользователя нет, возможно неправильный логин или пароль — проверьте данные',
    });
  }
  const id = randomUUID();
  sessions.add(id);
  res.setHeader('Set-Cookie', `session=${id}; HttpOnly; SameSite=Lax; Path=/`);
  res.json({ok: true});
});
app.get('/session', (req, res) =>
  res.json({loggedIn: sessions.has(sessionId(req))}),
);
app.post('/logout', (req, res) => {
  sessions.delete(sessionId(req));
  res.setHeader(
    'Set-Cookie',
    'session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0',
  );
  res.json({ok: true});
});
app.get('/featured', async (req, res, next) => {
  try {
    const products = await readJson(productsPath);
    res.json({
      hits: products.filter((item) => item.hit),
      newItems: products.filter((item) => item.new),
    });
  } catch (error) {
    next(error);
  }
});
app.get('/goods', requireLogin, async (req, res, next) => {
  try {
    const all = await readJson(productsPath);
    const categories = [...new Set(all.map((item) => item.category))];
    const colors = [
      ...new Set(
        all.map((item) => item.color).filter((color) => color !== 'не указан'),
      ),
    ];
    const selectedCategories = String(req.query.categories || '')
      .split(',')
      .filter(Boolean);
    const selectedColors = String(req.query.colors || '')
      .split(',')
      .filter(Boolean);
    const filterByColor =
      selectedColors.length > 0 &&
      !colors.every((color) => selectedColors.includes(color));
    const min =
      req.query.min === undefined || req.query.min === ''
        ? 0
        : Number(req.query.min);
    const max =
      req.query.max === undefined || req.query.max === ''
        ? Infinity
        : Number(req.query.max);
    const filtered = all.filter(
      (item) =>
        item.price >= min &&
        item.price <= max &&
        (!selectedCategories.length ||
          selectedCategories.includes(item.category)) &&
        (!filterByColor || selectedColors.includes(item.color)),
    );
    const sort = req.query.sort || 'new';
    if (sort === 'price-asc') {
      filtered.sort((a, b) => a.price - b.price);
    } else if (sort === 'price-desc') {
      filtered.sort((a, b) => b.price - a.price);
    } else if (sort === 'popular') {
      filtered.sort(
        (a, b) => Number(b.hit) - Number(a.hit) || b.rating - a.rating,
      );
    } else if (sort === 'popular-asc') {
      filtered.sort(
        (a, b) => Number(a.hit) - Number(b.hit) || a.rating - b.rating,
      );
    } else if (sort === 'old') {
      filtered.sort((a, b) => Number(a.new) - Number(b.new) || b.id - a.id);
    } else {
      filtered.sort((a, b) => Number(b.new) - Number(a.new) || a.id - b.id);
    }
    const limit = 9;
    const pages = Math.ceil(filtered.length / limit);
    const requestedPage = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const page = Math.min(requestedPage, Math.max(1, pages));
    res.json({
      products: filtered.slice((page - 1) * limit, page * limit),
      page,
      pages,
      total: filtered.length,
      categories,
      colors,
    });
  } catch (error) {
    next(error);
  }
});
app.get('/orders', requireLogin, async (req, res, next) => {
  try {
    res.json(await readJson(ordersPath));
  } catch (error) {
    next(error);
  }
});
app.post('/orders', requireLogin, async (req, res, next) => {
  try {
    const {items, phone, email, delivery, address, payment, packaging} =
      req.body;
    if (
      typeof phone !== 'string' ||
      !/^\+?[\d\s()-]+$/.test(phone.trim()) ||
      !/^\d{10,15}$/.test(phone.replace(/\D/g, ''))
    ) {
      return res.status(400).json({error: 'Введите корректный номер телефона'});
    }
    if (
      !Array.isArray(items) ||
      !items.length ||
      !['pickup', 'delivery'].includes(delivery) ||
      (delivery === 'delivery' &&
        (typeof address !== 'string' || !address.trim())) ||
      !['card', 'cash'].includes(payment)
    ) {
      return res.status(400).json({error: 'Проверьте данные заказа'});
    }
    const products = await readJson(productsPath);
    const orderItems = items.map(({id, quantity}) => {
      const product = products.find((item) => item.id === id);
      if (
        !product ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 999
      ) {
        return null;
      }
      return {id, name: product.name, price: product.price, quantity};
    });
    if (orderItems.some((item) => !item)) {
      return res.status(400).json({error: 'Некорректные товары'});
    }
    const save = orderWrites.then(async () => {
      const orders = await readJson(ordersPath);
      const order = {
        id: (orders.at(-1)?.id || 0) + 1,
        date: new Date().toISOString(),
        items: orderItems,
        total: orderItems.reduce(
          (sum, item) => sum + item.price * item.quantity,
          0,
        ),
        phone: phone.trim(),
        email: String(email || '').trim(),
        delivery,
        address: delivery === 'delivery' ? address.trim() : '',
        payment,
        packaging: Boolean(packaging),
      };
      orders.push(order);
      await writeFile(ordersPath, `${JSON.stringify(orders, null, 2)}\n`);
      return order;
    });
    orderWrites = save.catch(() => {});
    res.status(201).json(await save);
  } catch (error) {
    next(error);
  }
});
app.use((err, req, res, next) => {
  console.error(err);
  void next;
  res.status(500).json({error: 'Ошибка сервера'});
});
app.listen(8080, () =>
  process.stdout.write('Backend: http://localhost:8080\n'),
);
