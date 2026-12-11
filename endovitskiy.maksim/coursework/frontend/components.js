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
    <div class="product-info"><div class="meta"><span>${p.category}</span>${rating(p)}</div>
    <h3><button type="button" class="product-link" data-details="${p.id}">${p.name}</button></h3>
    <span class="muted">${p.color}</span><div class="product-bottom"><strong>${money(p.price)}</strong>
    ${shopping ? `<span class="buy" data-controls="${p.id}">${controls(p.id, cart[p.id])}</span>` : ''}</div></div></article>`;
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
    {length: Math.min(4, list.length)},
    (_, i) => list[(i + offset) % list.length],
  );
  return `<section class="collection" data-carousel="${key}"><div class="section-head">
  <h2>${key === 'hits' ? 'Хиты продаж' : 'Новинки'}</h2><div class="arrows">
  <button type="button" data-step="-1" aria-label="Предыдущие товары">←</button>
  <button type="button" data-step="1" aria-label="Следующие товары">→</button></div></div>
  <div class="shelf">${shown.map((p) => card(p, {}, false)).join('')}</div></section>`;
}

export function home(goods, offsets) {
  const hero = goods.find((p) => p.id === 3);
  return `<section class="hero"><div class="hero-copy"><p class="hero-category">Беспроводные наушники</p><h1>Музыка<br>без проводов</h1>
  <p class="hero-text">Накладная гарнитура с мягкими амбушюрами для любимых альбомов и долгих разговоров.</p>
  <a class="primary" href="#catalog">Перейти в каталог <span aria-hidden="true">↗</span></a></div>
  <div class="hero-art"><div class="record"></div>${picture(hero)}<button type="button" data-details="${hero.id}" class="hero-price" aria-label="Подробнее о гарнитуре за ${money(hero.price)}">${money(hero.price)} ↗</button></div></section>
  ${carousel(goods, 'hits', offsets.hits)}${carousel(goods, 'new', offsets.new)}
  <section class="benefits"><div><h3>Доставка в день заказа</h3><p>Курьером по Санкт-Петербургу</p></div><div><h3>Оригинальные товары</h3><p>С гарантией производителя</p></div><div><h3>Самовывоз</h3><p>Ежедневно с 10:00 до 20:00</p></div></section>
  <section class="contacts"><h2>Контакты</h2><p>Санкт-Петербург, Политехническая ул., 29</p><a href="tel:+78125550112">+7&nbsp;(812)&nbsp;555&#8209;01&#8209;12</a></section>`;
}

export const loginPage = `<section class="auth panel"><p class="crumb"><a href="#home">Главная</a> / Вход</p><h1>Вход в магазин</h1>
  <form data-login novalidate><label>Имя пользователя<input name="login" autocomplete="username" required><small>Заполните обязательное поле</small></label>
  <label>Пароль<input type="password" name="password" autocomplete="current-password" required><small>Заполните обязательное поле</small></label>
  <button class="primary" type="submit">Войти</button></form></section>`;
