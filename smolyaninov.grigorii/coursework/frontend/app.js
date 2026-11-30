const API = 'http://localhost:8080';
const app = document.querySelector('#app');
const header = document.querySelector('#header');
const footer = document.querySelector('#footer');
const dialog = document.querySelector('#dialog');
let loggedIn = false;
let cart = JSON.parse(localStorage.getItem('gadget-cart') || '[]');
let catalog = {products: [], categories: [], colors: [], page: 1, pages: 0};
let filters = {
  min: '',
  max: '',
  categories: [],
  colors: [],
  sort: 'new',
  page: 1,
};
let featured = {hits: [], newItems: []};
const positions = {hits: 0, newItems: 0};
let tab = 'cart';
let selected = new Set();
let renderVersion = 0;
let submittingOrder = false;

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[
        char
      ],
  );
const price = (value) => `${new Intl.NumberFormat('ru-RU').format(value)} ₽`;
const path = () => location.hash.slice(1) || '/';
const cartQuantity = (id) => cart.find((item) => item.id === id)?.quantity || 0;
const cartCount = () => cart.reduce((sum, item) => sum + item.quantity, 0);

async function api(url, options = {}) {
  const response = await fetch(API + url, {
    credentials: 'include',
    ...options,
    headers: {'Content-Type': 'application/json', ...options.headers},
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Ошибка соединения');
  }
  return data;
}
function saveCart() {
  localStorage.setItem('gadget-cart', JSON.stringify(cart));
  renderHeader();
}
function updateQuantity(product, change) {
  const item = cart.find((entry) => entry.id === product.id);
  if (item) {
    item.quantity += change;
    if (item.quantity <= 0) {
      cart = cart.filter((entry) => entry.id !== product.id);
      selected.delete(product.id);
    }
  } else if (change > 0) {
    cart.push({...product, quantity: 1});
  }
  saveCart();
}
const icon = (name) =>
  `<img class="icon" src="/assets/images/icons/${name}.svg" alt="" />`;

function renderHeader() {
  const current = path();
  header.innerHTML = `<div class="container header-inner"><a class="logo" href="#/"><span>Gadget</span> Hub</a><nav><a class="${current === '/catalog' ? 'active' : ''}" href="#/catalog">${icon('catalog')} Каталог</a>${loggedIn ? `<a class="${current === '/cart' ? 'active' : ''}" href="#/cart">${icon('card')} Корзина ${cartCount() ? `<span class="badge">${cartCount()}</span>` : ''}</a><button data-action="logout">${icon('profile')} Выйти</button>` : `<a href="#/login">${icon('profile')} Войти</a>`}</nav></div>`;
}
footer.innerHTML = `<div class="container footer-inner"><div><strong>Gadget Hub</strong><small>Магазин надежных гаджетов</small><small>© 2024 ООО «Гаджет Хаб». Все права защищены</small></div><a href="tel:88006783424">${icon('mobile')} 8 (800) 678-34-24</a><div class="socials"><a href="https://vk.com" aria-label="ВКонтакте"><img src="/assets/images/social%20icons/vk.png" alt="" /></a><a href="https://telegram.org" aria-label="Telegram"><img src="/assets/images/social%20icons/telegram.png" alt="" /></a><a href="https://whatsapp.com" aria-label="WhatsApp"><img src="/assets/images/social%20icons/whatsapp.png" alt="" /></a></div></div>`;
function labels(product) {
  return `<div class="labels">${product.new ? '<span class="label">Новинка</span>' : ''}${product.hit ? '<span class="label hit">Хит</span>' : ''}</div>`;
}
function controls(id) {
  const count = cartQuantity(id);
  if (!count) {
    return `<button class="primary" data-action="add" data-id="${id}">${icon('card')} В корзину</button>`;
  }
  return `<div class="counter"><button class="primary" data-action="add" data-id="${id}">${icon('card')} ${count} шт.</button><button data-action="minus" data-id="${id}" aria-label="Уменьшить количество">−</button><span>${count}</span><button data-action="plus" data-id="${id}" aria-label="Увеличить количество">+</button></div>`;
}
function productControls(id) {
  return `<div data-cart-controls="${id}">${controls(id)}</div>`;
}
function refreshProductControls(id) {
  for (const target of document.querySelectorAll(
    `[data-cart-controls="${id}"]`,
  )) {
    target.innerHTML = controls(id);
  }
}
function productCard(product, withCart = true) {
  return `<article class="product"><button class="product-card-button" data-action="product" data-id="${product.id}"><div class="product-image"><img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" />${labels(product)}</div><span class="price">${price(product.price)}</span><p class="product-name">${escapeHtml(product.name)}</p><div class="rating"><span>★</span> ${product.rating}</div></button>${withCart ? productControls(product.id) : ''}</article>`;
}
function carousel(type, title, description) {
  const items = featured[type];
  const cards = items.length
    ? Array.from(
        {length: Math.min(3, items.length)},
        (_, index) => items[(positions[type] + index) % items.length],
      )
    : [];
  return `<section class="home-section"><div><h2>${title}</h2><p>${description}</p></div><div class="carousel-wrap"><button class="carousel-arrow previous" data-action="slide" data-type="${type}" data-step="-1" aria-label="Назад">‹</button><div class="carousel">${cards.map((item) => productCard(item, false)).join('')}</div><button class="carousel-arrow next" data-action="slide" data-type="${type}" data-step="1" aria-label="Вперед">›</button></div></section>`;
}
async function renderHome(version) {
  const data = await api('/featured');
  if (version !== renderVersion) {
    return;
  }
  featured = data;
  app.innerHTML = `<div class="container"><div class="hero"><img src="/assets/images/banner.png" alt="Распродажа: умный робот-друг Red solution Reddy Air" /></div><div id="carousels"></div><section class="benefits"><h2>Преимущества</h2><div class="benefit-grid"><div class="benefit">Утром заказали,<br />вечером получили</div><div class="benefit">С товаром что-то не так?<br />Вернем деньги</div><div class="benefit">Только оригинальные товары</div></div></section><section class="contacts"><h2>Работаем 24/7</h2><div class="contact-grid"><strong>${icon('mobile')} 8 (800) 678-34-24</strong><strong>Почта: gadget@hub.ru</strong><strong>Санкт-Петербург, ул. Барочная, д. 7, корпус 2</strong></div></section></div>`;
  renderCarousels();
}
function renderCarousels() {
  const target = document.querySelector('#carousels');
  if (target) {
    target.innerHTML =
      carousel(
        'hits',
        'Хиты продаж',
        'Тысячи покупателей уже одобрили эти товары. Самые популярные и надежные гаджеты!',
      ) +
      carousel(
        'newItems',
        'Новинки',
        'Все самое новое и свежее на рынке электроники.',
      );
  }
}
function renderLogin() {
  app.innerHTML = `
    <div class="page-tint login-page">
      <h1>Добро пожаловать!</h1>
      <form id="login-form" class="login-box" novalidate>
        <label class="form-label">
          Логин<input name="username" autocomplete="username" required />
          <span class="error"></span>
        </label>
        <label class="form-label">
          Пароль<input name="password" type="password" autocomplete="current-password" required />
          <span class="error"></span>
        </label>
        <button class="primary">Войти</button>
      </form>
    </div>`;
}
function pagination() {
  if (catalog.pages <= 1) {
    return '';
  }
  const visible = new Set([1, 2, 3, catalog.page, catalog.pages]);
  let last = 0;
  let result = '';
  for (const page of [...visible]
    .filter((n) => n <= catalog.pages)
    .sort((a, b) => a - b)) {
    if (page - last > 1) {
      result += '<span>…</span>';
    }
    result += `<button data-action="page" data-page="${page}" class="${catalog.page === page ? 'selected' : ''}" aria-label="Страница ${page}">${page}</button>`;
    last = page;
  }
  return `<div class="pagination">${result}</div>`;
}
async function renderCatalog(version) {
  const params = new URLSearchParams({
    ...filters,
    categories: filters.categories.join(','),
    colors: filters.colors.join(','),
  });
  const data = await api(`/goods?${params}`);
  if (version !== renderVersion) {
    return;
  }
  catalog = data;
  filters.page = catalog.page;
  const sorts = [
    ['new', 'Новые'],
    ['old', 'Старые'],
    ['popular', 'Популярные'],
    ['popular-asc', 'Менее популярные'],
    ['price-asc', 'Подешевле'],
    ['price-desc', 'Подороже'],
  ];
  app.innerHTML = `<div class="container catalog"><h1>Каталог товаров</h1><div class="catalog-layout"><div><div class="sort">${sorts.map(([value, label]) => `<button data-action="sort" data-sort="${value}" class="${filters.sort === value ? 'selected' : ''}">${label}</button>`).join('')}</div>${catalog.products.length ? `<div class="products-grid">${catalog.products.map((item) => productCard(item)).join('')}</div>${pagination()}` : '<p>Товары по вашему запросу не найдены.</p>'}</div><form id="filter-form" class="filters"><fieldset><legend>Цена, ₽</legend><div class="price-inputs"><input type="number" min="0" name="min" placeholder="От" value="${escapeHtml(filters.min)}" aria-label="Цена от" /><input type="number" min="0" name="max" placeholder="До" value="${escapeHtml(filters.max)}" aria-label="Цена до" /></div></fieldset><fieldset><legend>Тип товара</legend>${catalog.categories.map((category) => `<label><input type="checkbox" name="categories" value="${escapeHtml(category)}" ${filters.categories.includes(category) ? 'checked' : ''} /> ${escapeHtml(category)}</label>`).join('')}</fieldset><fieldset><legend>Цвет</legend>${catalog.colors.map((color) => `<label><input type="checkbox" name="colors" value="${escapeHtml(color)}" ${filters.colors.includes(color) ? 'checked' : ''} /> ${escapeHtml(color)}</label>`).join('')}</fieldset><div class="filter-actions"><button class="primary">Показать</button><button type="button" class="link-button pink" data-action="reset">Сбросить</button></div></form></div></div>`;
}
function cartRow(item) {
  return `<div class="cart-row"><input type="checkbox" data-select="${item.id}" ${selected.has(item.id) ? 'checked' : ''} aria-label="Выбрать товар" /><img src="${escapeHtml(item.image)}" alt="" /><p>${escapeHtml(item.name)}</p><div class="counter"><button data-action="minus" data-id="${item.id}">−</button><span>${item.quantity}</span><button data-action="plus" data-id="${item.id}">+</button></div><strong>${price(item.price * item.quantity)}</strong><button class="link-button pink" data-action="delete" data-id="${item.id}">× Удалить</button></div>`;
}
function cartItems() {
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const allSelected = cart.every((item) => selected.has(item.id));
  return `
    <label><input type="checkbox" id="select-all" ${allSelected ? 'checked' : ''} /> Выбрать все</label>
    &nbsp; <button class="link-button pink" data-action="delete-selected">× Удалить выбранные</button>
    ${cart.map(cartRow).join('')}
    <p class="cart-total">${cartCount()} шт. на ${price(total)}</p>`;
}
function refreshCart() {
  if (path() !== '/cart' || tab !== 'cart') {
    return;
  }
  const panel = app.querySelector('#cart-items');
  if (cart.length && panel) {
    panel.innerHTML = cartItems();
  } else {
    return render();
  }
}
async function renderCart(version) {
  let content;
  if (tab === 'history') {
    const orders = await api('/orders');
    if (version !== renderVersion) {
      return;
    }
    content = `<div class="panel">${
      orders.length
        ? orders
            .slice()
            .reverse()
            .map(
              (order) =>
                `<div class="order"><strong>Заказ № ${order.id}</strong><p>${new Date(order.date).toLocaleDateString('ru-RU')} · ${order.items.reduce((sum, item) => sum + item.quantity, 0)} шт. · ${price(order.total)}</p></div>`,
            )
            .join('')
        : '<p>Заказов пока нет.</p>'
    }</div>`;
  } else if (!cart.length) {
    content =
      '<h2>Пока пусто</h2><p>Ознакомьтесь с новинками и хитами на главной<br />или найдите нужное в каталоге.</p><a class="primary" href="#/catalog">Перейти в каталог</a>';
  } else {
    content = `
      <div class="panel" id="cart-items">${cartItems()}</div>
      <section class="checkout">
        <h2>Оформление заказа</h2>
        <div class="panel">
          <form id="order-form" class="checkout-form" novalidate>
            <div class="checkout-fields">
              <label class="form-label">
                Телефон *<input name="phone" type="tel" /><span class="error"></span>
              </label>
              <label class="form-label">
                E-mail<input name="email" type="email" /><span class="error"></span>
              </label>
            </div>
            <div class="radio-row">
              <label><input type="radio" name="delivery" value="pickup" checked /> Самовывоз</label>
              <label><input type="radio" name="delivery" value="delivery" /> Доставка</label>
            </div>
            <label class="form-label" id="address-field" hidden>
              Адрес доставки *<input name="address" /><span class="error"></span>
            </label>
            <label class="form-label">
              Способ оплаты
              <select name="payment">
                <option value="card">По карте</option>
                <option value="cash">Наличными</option>
              </select>
            </label>
            <p><label><input type="checkbox" name="packaging" /> Нужна упаковка</label></p>
            <button type="submit" class="primary"${submittingOrder ? ' disabled' : ''}>Оформить заказ</button>
          </form>
        </div>
      </section>`;
  }
  app.innerHTML = `<div class="page-tint"><div class="container"><div class="tabs"><button data-action="tab" data-tab="cart" class="${tab === 'cart' ? 'selected' : ''}">Корзина</button><button data-action="tab" data-tab="history" class="${tab === 'history' ? 'selected' : ''}">История заказов</button></div>${content}</div></div>`;
}
function modal(content, small = false) {
  dialog.classList.toggle('modal-small', small);
  dialog.innerHTML = `<button class="dialog-close" data-action="close" aria-label="Закрыть">×</button>${content}`;
  if (!dialog.open) {
    dialog.showModal();
  }
}
function showProduct(product) {
  modal(
    `<div class="modal-product"><div><img class="modal-product-image" src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" /></div><div><h2>${escapeHtml(product.name)}</h2><p>${product.new ? '<span class="label">Новинка</span>' : ''} ${product.hit ? '<span class="label hit">Хит</span>' : ''}</p><div class="rating"><span>★</span> ${product.rating}</div><p>${escapeHtml(product.description)}</p><h3>Характеристики</h3>${Object.entries(
      product.specifications,
    )
      .map(([key, value]) => `<p>${escapeHtml(key)}: ${escapeHtml(value)}</p>`)
      .join(
        '',
      )}<strong class="price">${price(product.price)}</strong>${productControls(product.id)}</div></div>`,
  );
}
function findProduct(id) {
  return [
    ...catalog.products,
    ...featured.hits,
    ...featured.newItems,
    ...cart,
  ].find((item) => item.id === id);
}
async function render() {
  const version = ++renderVersion;
  const current = path();
  if (!loggedIn && (current === '/catalog' || current === '/cart')) {
    location.hash = '/login';
    return;
  }
  renderHeader();
  try {
    if (current === '/login') {
      renderLogin();
    } else if (current === '/catalog') {
      await renderCatalog(version);
    } else if (current === '/cart') {
      await renderCart(version);
    } else {
      await renderHome(version);
    }
  } catch (error) {
    if (version === renderVersion) {
      app.innerHTML = `<div class="container catalog"><p>Не удалось загрузить данные: ${escapeHtml(error.message)}</p></div>`;
    }
  }
}
function fieldError(input, message) {
  input.classList.toggle('invalid', Boolean(message));
  input.parentElement.querySelector('.error').textContent = message;
}
function alertMessage(message) {
  modal(
    `<h2>Сообщение</h2><p>${escapeHtml(message)}</p><button class="primary" data-action="close">Ок</button>`,
    true,
  );
}

async function submitOrder(form) {
  if (submittingOrder || !cart.length) {
    return;
  }
  const data = new FormData(form);
  const {phone, email, address} = form.elements;
  const phoneValue = phone.value.trim();
  const delivery = data.get('delivery');
  let phoneError = '';
  if (!phoneValue) {
    phoneError = 'Заполните обязательное поле';
  } else if (
    !/^\+?[\d\s()-]+$/.test(phoneValue) ||
    !/^\d{10,15}$/.test(phoneValue.replace(/\D/g, ''))
  ) {
    phoneError = 'Введите корректный номер телефона';
  }
  const emailError = email.validity.valid ? '' : 'Введите корректную почту';
  const addressError =
    delivery === 'delivery' && !address.value.trim()
      ? 'Заполните обязательное поле'
      : '';
  fieldError(phone, phoneError);
  fieldError(email, emailError);
  fieldError(address, addressError);
  if (phoneError || emailError || addressError) {
    return;
  }

  const items = cart.map(({id, quantity}) => ({id, quantity}));
  submittingOrder = true;
  form.querySelector('button[type="submit"]').disabled = true;
  try {
    const order = await api('/orders', {
      method: 'POST',
      body: JSON.stringify({
        items,
        phone: phoneValue,
        email: email.value,
        delivery,
        address: address.value,
        payment: data.get('payment'),
        packaging: data.has('packaging'),
      }),
    });
    const ordered = new Map(items.map(({id, quantity}) => [id, quantity]));
    for (const item of cart) {
      item.quantity -= ordered.get(item.id) ?? 0;
    }
    cart = cart.filter((item) => item.quantity > 0);
    selected.clear();
    saveCart();
    for (const {id} of items) {
      refreshProductControls(id);
    }
    await refreshCart();
    modal(
      `<h2>Спасибо, ваш заказ успешно оформлен</h2><p>Номер заказа: ${order.id}</p><button class="primary" data-action="close">Ок</button>`,
      true,
    );
  } finally {
    submittingOrder = false;
    app
      .querySelector('#order-form button[type="submit"]')
      ?.removeAttribute('disabled');
  }
}

document.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  try {
    if (form.id === 'login-form') {
      const username = form.elements.username;
      const password = form.elements.password;
      fieldError(
        username,
        username.value.trim() ? '' : 'Заполните обязательное поле',
      );
      fieldError(
        password,
        password.value.trim() ? '' : 'Заполните обязательное поле',
      );
      if (!username.value.trim() || !password.value.trim()) {
        return;
      }
      await api('/login', {
        method: 'POST',
        body: JSON.stringify({
          username: username.value.trim(),
          password: password.value,
        }),
      });
      loggedIn = true;
      location.hash = '/';
    }
    if (form.id === 'filter-form') {
      const data = new FormData(form);
      filters = {
        ...filters,
        min: data.get('min'),
        max: data.get('max'),
        categories: data.getAll('categories'),
        colors: data.getAll('colors'),
        page: 1,
      };
      await render();
    }
    if (form.id === 'order-form') {
      await submitOrder(form);
    }
  } catch (error) {
    alertMessage(
      error.message === 'Failed to fetch'
        ? 'Не удалось связаться с сервером'
        : error.message,
    );
  }
});

document.addEventListener('change', (event) => {
  if (event.target.name === 'delivery') {
    document.querySelector('#address-field').hidden =
      event.target.value !== 'delivery';
  }
  if (event.target.id === 'select-all') {
    selected = event.target.checked
      ? new Set(cart.map((item) => item.id))
      : new Set();
    document.querySelectorAll('[data-select]').forEach((input) => {
      input.checked = event.target.checked;
    });
  }
  if (event.target.dataset.select) {
    const id = Number(event.target.dataset.select);
    if (event.target.checked) {
      selected.add(id);
    } else {
      selected.delete(id);
    }
    const all = document.querySelector('#select-all');
    if (all) {
      all.checked =
        cart.length > 0 && cart.every((item) => selected.has(item.id));
    }
  }
});

document.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) {
    return;
  }
  const action = button.dataset.action;
  const id = Number(button.dataset.id);
  try {
    if (action === 'logout') {
      await api('/logout', {method: 'POST'});
      loggedIn = false;
      if (path() === '/') {
        await render();
      } else {
        location.hash = '/';
      }
    }
    if (action === 'slide') {
      const type = button.dataset.type;
      positions[type] =
        (positions[type] +
          Number(button.dataset.step) +
          featured[type].length) %
        featured[type].length;
      renderCarousels();
    }
    if (action === 'product') {
      const product = findProduct(id);
      if (product) {
        showProduct(product);
      }
    }
    if (['add', 'plus', 'minus'].includes(action)) {
      if (!loggedIn) {
        if (dialog.open) {
          dialog.close();
        }
        location.hash = '/login';
        return;
      }
      const product = findProduct(id);
      if (!product) {
        return;
      }
      updateQuantity(product, action === 'minus' ? -1 : 1);
      refreshProductControls(id);
      await refreshCart();
    }
    if (action === 'close') {
      dialog.close();
    }
    if (action === 'page') {
      filters.page = Number(button.dataset.page);
      await render();
      if (path() === '/catalog') {
        window.scrollTo(0, 0);
      }
    }
    if (action === 'sort') {
      filters.sort = button.dataset.sort;
      filters.page = 1;
      await render();
    }
    if (action === 'reset') {
      filters = {
        min: '',
        max: '',
        categories: [],
        colors: [],
        sort: 'new',
        page: 1,
      };
      await render();
    }
    if (action === 'tab') {
      tab = button.dataset.tab;
      await render();
    }
    if (action === 'delete' || action === 'delete-selected') {
      const ids = action === 'delete' ? [id] : [...selected];
      if (!ids.length) {
        return;
      }
      dialog.dataset.remove = ids.join(',');
      modal(
        '<h2>Удалить товары?</h2><p>Вы уверены, что хотите удалить выбранные товары?</p><button class="primary" data-action="confirm-delete">Удалить</button> &nbsp; <button class="link-button" data-action="close">Отмена</button>',
        true,
      );
    }
    if (action === 'confirm-delete') {
      const ids = dialog.dataset.remove.split(',').map(Number);
      cart = cart.filter((item) => !ids.includes(item.id));
      ids.forEach((itemId) => selected.delete(itemId));
      saveCart();
      dialog.close();
      await refreshCart();
    }
  } catch (error) {
    alertMessage(
      error.message === 'Failed to fetch'
        ? 'Не удалось связаться с сервером'
        : error.message,
    );
  }
});
window.addEventListener('hashchange', render);
try {
  ({loggedIn} = await api('/session'));
} catch {
  loggedIn = false;
}
render();
