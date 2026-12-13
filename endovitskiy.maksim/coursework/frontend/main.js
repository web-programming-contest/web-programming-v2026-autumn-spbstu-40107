import {
  carousel,
  controls,
  details,
  home,
  loginPage,
  money,
} from './components.js';
import {catalogPage, defaultFilters, showResults} from './catalog.js';
import {
  cartMessage,
  cartPage,
  cartRows,
  checkout,
  historyList,
} from './cart.js';

const main = document.querySelector('main');
const dialog = document.querySelector('dialog');
const apiRoot = `http://${location.hostname}:8080`;
const catalog = {page: 1, sort: 'released-desc', filters: defaultFilters()};
const offsets = {hits: 0, new: 0};
const selected = new Set();
let goods = [];
let user = null;
let cart = {};
let route = '';
let ready = false;
let placing = false;
let lastAttempt;
let success = false;
let deleteIds = [];
let viewVersion = 0;

function cartKey() {
  return `gadget-hub.cart.${user}`;
}
function readCart() {
  try {
    const stored = JSON.parse(localStorage.getItem(cartKey()));
    return Object.fromEntries(
      goods
        .filter(
          (p) =>
            Number.isInteger(stored?.[p.id]) &&
            stored[p.id] > 0 &&
            stored[p.id] <= 999,
        )
        .map((p) => [p.id, stored[p.id]]),
    );
  } catch {
    return {};
  }
}
function setUser(next) {
  user = next;
  cart = user ? readCart() : {};
  selected.clear();
  success = false;
  lastAttempt = undefined;
}
function saveCart() {
  if (Object.keys(cart).length) {
    localStorage.setItem(cartKey(), JSON.stringify(cart));
  } else {
    localStorage.removeItem(cartKey());
  }
}

async function api(path, body) {
  const options = {credentials: 'include'};
  if (body !== undefined) {
    Object.assign(options, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(body),
    });
  }
  let response;
  try {
    response = await fetch(apiRoot + path, options);
  } catch {
    throw new Error(
      'Нет связи с сервером. Проверьте подключение и повторите попытку.',
    );
  }
  const data = await response.json();
  if (!response.ok) {
    if (response.status === 401 && path !== '/login') {
      setUser(null);
      location.hash = 'login';
    }
    throw new Error(data.message);
  }
  return data;
}
function openDialog(markup) {
  dialog.querySelector('.dialog-body').innerHTML = markup;
  if (!dialog.open) {
    dialog.showModal();
  }
}
function report(error) {
  openDialog(
    '<h2 id="dialog-title">Не удалось выполнить действие</h2><p class="error-message"></p>',
  );
  dialog.querySelector('.error-message').textContent = error.message;
}
function header() {
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  const active = (name) =>
    route === name || (name === 'cart' && route === 'history')
      ? 'aria-current="page"'
      : '';
  const icon = (name) =>
    `<img src="/assets/${name}.svg" width="18" height="18" alt="">`;
  document.querySelector('.nav').innerHTML =
    `<a href="#catalog" ${active('catalog')}>${icon('catalog')}Каталог</a>${user ? `<a href="#cart" ${active('cart')}>${icon('card')}Корзина ${count ? `<span class="badge">${count}</span>` : ''}</a><button type="button" data-logout>${icon('profile')}Выйти</button>` : `<a href="#login" ${active('login')}>${icon('profile')}Войти</a>`}`;
}
function drawCart() {
  const area = main.querySelector('.purchases');
  if (!Object.keys(cart).length) {
    area.innerHTML = cartMessage(success);
    return;
  }
  if (!area.querySelector('[data-checkout]')) {
    area.innerHTML = `<div class="cart-panel"><div class="cart-tools"><button type="button" class="text-button" data-bulk>Удалить отмеченные</button></div><div class="cart-rows"></div><div class="order-total"></div></div>${checkout}`;
  }
  area.querySelector('.cart-rows').innerHTML = cartRows(goods, cart, selected);
  area.querySelector('[data-bulk]').disabled = !selected.size;
  area.querySelector('.order-total').textContent =
    `Итого: ${money(goods.reduce((sum, p) => sum + p.price * (cart[p.id] || 0), 0))}`;
}

async function render() {
  if (!ready) {
    return;
  }
  const version = ++viewVersion;
  if (dialog.open) {
    dialog.close();
  }
  route = location.hash.slice(1) || 'home';
  if (!['catalog', 'cart', 'history', 'login', 'home'].includes(route)) {
    route = 'home';
  }
  if (!user && ['catalog', 'cart', 'history'].includes(route)) {
    location.replace('#login');
    return;
  }
  if (user && route === 'login') {
    location.replace('#home');
    return;
  }
  header();
  const names = {
    home: 'Магазин гаджетов',
    login: 'Вход',
    catalog: 'Каталог товаров',
    cart: 'Корзина',
    history: 'История заказов',
  };
  document.title = `${names[route]} — Gadget Hub`;
  if (route === 'home') {
    main.innerHTML = home(goods, offsets);
  }
  if (route === 'login') {
    main.innerHTML = loginPage;
  }
  if (route === 'catalog') {
    main.innerHTML = catalogPage(goods, catalog);
    showResults(goods, cart, catalog);
  }
  if (route === 'cart' || route === 'history') {
    main.innerHTML = cartPage(route === 'history');
    if (route === 'cart') {
      drawCart();
    } else {
      const area = main.querySelector('.purchases');
      area.textContent = 'Загрузка заказов…';
      try {
        const orders = await api('/orders');
        if (version === viewVersion) {
          area.innerHTML = historyList(orders);
        }
      } catch (error) {
        if (version === viewVersion) {
          area.textContent = 'История временно недоступна.';
          report(error);
        }
      }
    }
  }
}

function updateCart() {
  saveCart();
  header();
  if (route === 'cart') {
    drawCart();
  }
  document.querySelectorAll('[data-controls]').forEach((el) => {
    const id = Number(el.dataset.controls);
    el.innerHTML = controls(id, cart[id]);
  });
}

function confirmRemoval(ids) {
  deleteIds = ids;
  openDialog(
    '<h2 id="dialog-title">Вы уверены, что хотите удалить?</h2><p>Выбранные товары будут удалены из корзины.</p><div class="inline"><button type="button" class="secondary" data-cancel>Отмена</button><button type="button" class="primary" data-confirm>Удалить</button></div>',
  );
}

document.addEventListener('click', async (event) => {
  const target = event.target.closest('button, a, [data-product]');
  if (!target) {
    return;
  }
  const d = target.dataset;
  try {
    if (target.matches('.close,[data-cancel]')) {
      dialog.close();
    } else if ('logout' in d) {
      if (placing) {
        return;
      }
      await api('/logout', {});
      setUser(null);
      location.hash = 'home';
      await render();
    } else if ('retry' in d) {
      await init();
    } else if ('details' in d || 'product' in d) {
      const p = goods.find(
        (item) => item.id === Number(d.details || d.product),
      );
      openDialog(details(p, cart, user));
    } else if ('plus' in d || 'minus' in d) {
      if (placing || !user) {
        return;
      }
      const id = Number(d.plus || d.minus);
      const count = (cart[id] || 0) + (d.plus ? 1 : -1);
      if (count <= 0 && route === 'cart') {
        confirmRemoval([id]);
        return;
      }
      if (count <= 0) {
        delete cart[id];
        selected.delete(id);
      } else {
        cart[id] = Math.min(count, 999);
      }
      success = false;
      updateCart();
    } else if ('remove' in d || 'bulk' in d) {
      if (!placing) {
        confirmRemoval(d.remove ? [Number(d.remove)] : [...selected]);
      }
    } else if ('confirm' in d) {
      for (const id of deleteIds) {
        delete cart[id];
        selected.delete(id);
      }
      dialog.close();
      updateCart();
    } else if ('step' in d) {
      const section = target.closest('[data-carousel]');
      const key = section.dataset.carousel;
      const length = goods.filter((p) =>
        key === 'hits' ? p.isHit : p.isNew,
      ).length;
      offsets[key] = (offsets[key] + Number(d.step) + length) % length;
      section.outerHTML = carousel(goods, key, offsets[key]);
      main
        .querySelector(`[data-carousel="${key}"] [data-step="${d.step}"]`)
        .focus({preventScroll: true});
    } else if (target.matches('.filter-toggle')) {
      target.setAttribute(
        'aria-expanded',
        String(target.getAttribute('aria-expanded') === 'false'),
      );
    } else if ('sort' in d) {
      const [field, direction] = catalog.sort.split('-');
      const ascending =
        field === d.sort ? direction === 'desc' : d.sort === 'price';
      catalog.sort = `${d.sort}-${ascending ? 'asc' : 'desc'}`;
      catalog.page = 1;
      showResults(goods, cart, catalog);
    } else if ('page' in d) {
      catalog.page = Number(d.page);
      showResults(goods, cart, catalog);
      main.querySelector('.toolbar').scrollIntoView({block: 'start'});
    } else if ('reset' in d) {
      catalog.filters = defaultFilters();
      catalog.page = 1;
      await render();
    }
  } catch (error) {
    report(error);
  }
});

document.addEventListener('change', (event) => {
  const el = event.target;
  if (el.name === 'selected') {
    const id = Number(el.value);
    if (el.checked) {
      selected.add(id);
    } else {
      selected.delete(id);
    }
    main.querySelector('[data-bulk]').disabled = !selected.size;
  }
  if (el.name === 'delivery') {
    const address = el.form.elements.address;
    const courier = el.value === 'courier';
    address.disabled = !courier;
    address.required = courier;
    address.closest('label').hidden = !courier;
  }
});
function validate(form) {
  for (const el of form.querySelectorAll('input:not([disabled])')) {
    let invalid = el.required && !el.value.trim();
    if (el.name === 'phone') {
      invalid =
        !/^[+\d\s()-]+$/.test(el.value) ||
        !/^\d{7,15}$/.test(el.value.replace(/\D/g, ''));
    }
    if (el.name === 'email' && el.value) {
      invalid = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim());
    }
    el.setCustomValidity(invalid ? 'Проверьте поле' : '');
  }
  form.classList.add('validated');
  form.querySelector(':invalid')?.focus();
  return form.checkValidity();
}
document.addEventListener('input', (event) => {
  const input = event.target;
  if (input instanceof HTMLInputElement) {
    input.setCustomValidity('');
    const bound = input.dataset.bound;
    if (bound) {
      const other = input.form.querySelector(
        `[data-bound="${bound === 'min' ? 'max' : 'min'}"]`,
      );
      input.value =
        bound === 'min'
          ? Math.min(input.valueAsNumber, other.valueAsNumber)
          : Math.max(input.valueAsNumber, other.valueAsNumber);
      input.form.elements[bound].value = input.value;
    } else if (input.name === 'min' || input.name === 'max') {
      const slider = input.form.querySelector(`[data-bound="${input.name}"]`);
      slider.value =
        input.value || (input.name === 'min' ? slider.min : slider.max);
    }
  }
});
document.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  const values = new FormData(form);
  if (form.hasAttribute('data-filter')) {
    catalog.filters = {
      min: values.get('min'),
      max: values.get('max'),
      category: values.getAll('category'),
      color: values.getAll('color'),
    };
    catalog.page = 1;
    showResults(goods, cart, catalog);
    return;
  }
  const submit = form.querySelector('[type="submit"]');
  if (submit.disabled || !validate(form)) {
    return;
  }
  submit.disabled = true;
  try {
    if (form.hasAttribute('data-login')) {
      const result = await api('/login', Object.fromEntries(values));
      setUser(result.user);
      location.hash = 'home';
    } else if (form.hasAttribute('data-checkout') && !placing) {
      placing = true;
      const items = Object.entries(cart).map(([id, quantity]) => ({
        id: Number(id),
        quantity,
      }));
      const order = {
        ...Object.fromEntries(values),
        gift: values.has('gift'),
        items,
      };
      const signature = JSON.stringify(order);
      if (lastAttempt?.signature !== signature) {
        lastAttempt = {signature, id: crypto.randomUUID()};
      }
      await api('/orders', {...order, requestId: lastAttempt.id});
      lastAttempt = undefined;
      cart = {};
      selected.clear();
      success = true;
      updateCart();
    }
  } catch (error) {
    report(error);
  } finally {
    placing = false;
    submit.disabled = false;
  }
});

async function init() {
  try {
    const [products, session] = await Promise.all([
      api('/goods'),
      api('/session'),
    ]);
    goods = products;
    setUser(session.user);
    ready = true;
    await render();
  } catch (error) {
    main.innerHTML =
      '<section class="empty panel"><h1>Магазин временно недоступен</h1><button type="button" class="primary" data-retry>Попробовать снова</button></section>';
    report(error);
  }
}
window.addEventListener('hashchange', () => {
  window.scrollTo(0, 0);
  render();
});
window.addEventListener('storage', (event) => {
  if (user && (event.key === cartKey() || event.key === null)) {
    cart = readCart();
    selected.clear();
    header();
    if (route === 'cart') {
      drawCart();
    } else if (route === 'catalog') {
      showResults(goods, cart, catalog);
    }
  }
});
init();
