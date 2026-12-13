import {mkdir, readFile, rename, writeFile} from 'node:fs/promises';
import {dirname} from 'node:path';
import {goods} from './goods.mjs';

export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function rejectOrder(message) {
  throw new RequestError(400, message);
}

function orderDetails(input) {
  if (
    !Array.isArray(input.items) ||
    !input.items.length ||
    input.items.length > goods.length
  ) {
    rejectOrder('В заказе должны быть товары.');
  }
  const seen = new Set();
  const items = input.items.map((row) => {
    const product = goods.find(({id}) => id === row?.id);
    if (
      !product ||
      seen.has(product.id) ||
      !Number.isSafeInteger(row.quantity) ||
      row.quantity < 1 ||
      row.quantity > 999
    ) {
      rejectOrder('Проверьте состав корзины.');
    }
    seen.add(product.id);
    return {
      id: product.id,
      name: product.name,
      color: product.color,
      price: product.price,
      quantity: row.quantity,
    };
  });
  const {delivery, payment, gift} = input;
  const field = (key) =>
    typeof input[key] === 'string' ? input[key].trim() : '';
  const phone = field('phone');
  const email = field('email');
  const address = delivery === 'courier' ? field('address') : '';
  if (
    !/^[+\d\s()-]+$/.test(phone) ||
    !/^\d{7,15}$/.test(phone.replace(/\D/g, ''))
  ) {
    rejectOrder('Проверьте номер телефона.');
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    rejectOrder('Проверьте электронную почту.');
  }
  if (
    !['pickup', 'courier'].includes(delivery) ||
    (delivery === 'courier' && !address) ||
    !['card', 'cash'].includes(payment) ||
    typeof gift !== 'boolean'
  ) {
    rejectOrder('Проверьте условия получения и оплаты.');
  }
  return {
    items,
    phone,
    email,
    address,
    delivery,
    payment,
    gift,
    quantity: items.reduce((sum, row) => sum + row.quantity, 0),
    total: items.reduce((sum, row) => sum + row.quantity * row.price, 0),
  };
}

export function orderStore(file) {
  let pending = Promise.resolve();
  async function read() {
    try {
      return JSON.parse(await readFile(file, 'utf8'));
    } catch (error) {
      if (error.code === 'ENOENT') {
        return [];
      }
      throw error;
    }
  }
  return {
    async list(user) {
      await pending;
      return (await read()).filter((order) => order.user === user).reverse();
    },
    create(user, input) {
      const details = orderDetails(input);
      const requestId = input.requestId;
      if (
        requestId !== undefined &&
        (typeof requestId !== 'string' || !/^[a-f0-9-]{36}$/i.test(requestId))
      ) {
        rejectOrder('Неверный идентификатор покупки.');
      }
      const save = pending.then(async () => {
        const orders = await read();
        if (requestId) {
          const existing = orders.find(
            (order) => order.user === user && order.requestId === requestId,
          );
          if (existing) {
            return existing;
          }
        }
        const order = {
          id: (orders.at(-1)?.id ?? 0) + 1,
          date: new Date().toISOString(),
          user,
          requestId,
          ...details,
        };
        await mkdir(dirname(file), {recursive: true});
        await writeFile(
          `${file}.tmp`,
          `${JSON.stringify([...orders, order], null, 2)}\n`,
          'utf8',
        );
        await rename(`${file}.tmp`, file);
        return order;
      });
      pending = save.catch(() => {});
      return save;
    },
  };
}
