import {controls, money, picture} from './components.js';
export function cartPage(history) {
  return `<p class="crumb"><a href="#home">Главная</a> / Корзина</p><h1>Мои покупки</h1>
  <nav class="tabs" aria-label="Разделы покупок"><a href="#cart" ${history ? '' : 'aria-current="page"'}>Корзина</a><a href="#history" ${history ? 'aria-current="page"' : ''}>История заказов</a></nav>
  <section class="purchases" aria-label="${history ? 'История заказов' : 'Корзина'}"></section>`;
}

export const checkout = `<section class="checkout panel"><h2>Оформление заказа</h2><form data-checkout novalidate>
  <div class="form-grid"><label>Телефон<input type="tel" name="phone" autocomplete="tel" required><small>Введите номер из 7–15 цифр</small></label>
  <label>Электронная почта (необязательно)<input type="email" name="email" autocomplete="email"><small>Проверьте адрес почты</small></label></div>
  <fieldset><legend>Способ получения</legend><div class="inline"><label class="check"><input type="radio" name="delivery" value="pickup" checked>Самовывоз</label>
  <label class="check"><input type="radio" name="delivery" value="courier">Доставка</label></div></fieldset>
  <label class="address" hidden>Адрес доставки<input name="address" autocomplete="street-address" disabled><small>Укажите адрес доставки</small></label>
  <label>Оплата<select name="payment"><option value="card">По карте</option><option value="cash">Наличными</option></select></label>
  <label class="check"><input type="checkbox" name="gift">Нужна подарочная упаковка</label>
  <div class="order-total"></div><button type="submit" class="primary">Оформить заказ</button></form></section>`;

export function cartRows(goods, cart, selected) {
  return goods
    .filter((p) => cart[p.id])
    .map(
      (p) => `<article class="cart-row">
  <input type="checkbox" name="selected" value="${p.id}" aria-label="Выбрать ${p.name}, ${p.color}" ${selected.has(p.id) ? 'checked' : ''}>
  ${picture(p)}<div><h3>${p.name}</h3><span class="muted">${p.color} · ${money(p.price)} за шт.</span></div>
  ${controls(p.id, cart[p.id])}<strong>${money(p.price * cart[p.id])}</strong>
  <button type="button" class="text-button" data-remove="${p.id}">Удалить</button></article>`,
    )
    .join('');
}

export function historyList(orders) {
  if (!orders.length) {
    return '<div class="empty panel"><h2>Заказов пока нет</h2><a href="#catalog">Перейти в каталог</a></div>';
  }
  return `<div class="table-wrap"><table><caption class="visually-hidden">История заказов</caption><thead><tr><th>Заказ</th><th>Дата оформления</th><th>Количество товаров</th><th>Сумма</th></tr></thead><tbody>${orders.map((o) => `<tr><th scope="row">№ ${o.id}</th><td>${new Date(o.date).toLocaleDateString('ru-RU')}</td><td>${o.quantity}</td><td>${money(o.total)}</td></tr>`).join('')}</tbody></table></div>`;
}
