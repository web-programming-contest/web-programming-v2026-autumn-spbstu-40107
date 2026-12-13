export const money = (value) =>
  new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 0,
  }).format(value);
export const picture = (p) =>
  `<img src="${p.image}" alt="${p.name}, ${p.color.toLowerCase()}">`;
export const rating = (p) =>
  `<span class="rating" aria-label="Рейтинг ${p.rating} из 5"><span aria-hidden="true">★</span> ${p.rating.toFixed(1).replace('.', ',')}</span>`;
const tags = (p) =>
  `<span class="tags">${p.isHit ? '<span class="tag hit">Хит</span>' : ''}${p.isNew ? '<span class="tag new">Новинка</span>' : ''}</span>`;

export function controls(id, count) {
  if (!count) {
    return `<button type="button" class="add" data-plus="${id}">В корзину</button>`;
  }
  return `<span class="counter"><button type="button" data-minus="${id}" aria-label="Уменьшить количество">−</button><b aria-live="polite">${count}</b><button type="button" data-plus="${id}" aria-label="Увеличить количество" ${count >= 999 ? 'disabled' : ''}>+</button></span>`;
}

export function card(p, cart, shopping) {
  return `<article class="product" data-product="${p.id}">
    <div class="product-image">${picture(p)}${tags(p)}</div>
    <div class="product-info"><strong class="price">${money(p.price)}</strong>
    <h3><button type="button" class="product-link" data-details="${p.id}">${p.name}, ${p.color.toLowerCase()}</button></h3>
    ${rating(p)}
    ${shopping ? `<div class="buy" data-controls="${p.id}">${controls(p.id, cart[p.id])}</div>` : ''}</div></article>`;
}

export function details(p, cart, user) {
  return `<div class="detail"><div class="detail-image">${picture(p)}${tags(p)}</div>
  <div><div class="meta"><span>${p.category}</span>${rating(p)}</div>
  <h2 id="dialog-title">${p.name}</h2><p>${p.description}</p>
  <h3>Характеристики</h3><dl>${Object.entries(p.specs)
    .map(([key, value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`)
    .join('')}</dl>
  <div class="product-bottom"><strong>${money(p.price)}</strong>${user ? `<span data-controls="${p.id}">${controls(p.id, cart[p.id])}</span>` : '<a class="primary" href="#login">Войти для покупки</a>'}</div></div></div>`;
}

export function carousel(goods, key, offset) {
  const list = goods.filter((p) => (key === 'hits' ? p.isHit : p.isNew));
  const shown = Array.from(
    {length: Math.min(3, list.length)},
    (_, i) => list[(i + offset) % list.length],
  );
  const hits = key === 'hits';
  return `<section class="collection" data-carousel="${key}"><div class="section-head">
  <img src="/assets/icons/${hits ? 'fire' : 'sparkles'}.png" alt="" width="36" height="36">
  <h2>${hits ? 'Хиты продаж' : 'Новинки'}</h2>
  <p>${hits ? 'Самые популярные гаджеты по выбору покупателей.' : 'Последние поступления в нашем каталоге.'}</p></div>
  <div class="carousel-window"><div class="shelf">${shown.map((p) => card(p, {}, false)).join('')}</div>
  <button type="button" class="previous" data-step="-1" aria-label="Предыдущие товары">‹</button>
  <button type="button" class="next" data-step="1" aria-label="Следующие товары">›</button></div></section>`;
}

export function home(goods, offsets) {
  return `<h1 class="visually-hidden">Магазин Gadget Hub</h1>
  <a href="#catalog" class="hero"><img src="/assets/banner.webp" alt="Super Sale — скидка 10% на робота Reddy Air. Перейти в каталог"></a>
  ${carousel(goods, 'hits', offsets.hits)}${carousel(goods, 'new', offsets.new)}
  <section class="home-section"><h2>Преимущества</h2><div class="benefits">
  <div><img src="/assets/icons/rocket.png" alt=""><h3>Доставка в день заказа</h3></div>
  <div><img src="/assets/icons/refund.png" alt=""><h3>Возврат товаров</h3></div>
  <div><img src="/assets/icons/original.png" alt=""><h3>Оригинальные товары с гарантией</h3></div></div></section>
  <section class="home-section"><h2>Контакты</h2><div class="contacts">
  <a href="tel:+78125550112"><img src="/assets/icons/phone.png" alt="">+7&nbsp;(812)&nbsp;555&#8209;01&#8209;12</a>
  <a href="mailto:gadget@hub.ru"><img src="/assets/icons/mail.png" alt="">gadget@hub.ru</a>
  <span><img src="/assets/icons/pin.png" alt="">Санкт-Петербург, Политехническая ул., 29</span></div></section>`;
}

export const loginPage = `<section class="auth"><div class="auth-inner"><h1>Добро пожаловать!</h1>
  <form data-login novalidate><label>Логин<input name="login" autocomplete="username" required><small>Заполните обязательное поле</small></label>
  <label>Пароль<input type="password" name="password" autocomplete="current-password" required><small>Заполните обязательное поле</small></label>
  <button class="primary" type="submit">Войти</button><p class="muted">Демо-доступ: student / gadget12</p></form></div></section>`;
