import {card} from './components.js';
const pageSize = 6;
export function defaultFilters() {
  return {min: '', max: '', category: [], color: []};
}

function group(goods, field, title, selected) {
  const values = [...new Set(goods.map((p) => p[field]))].sort((a, b) =>
    a.localeCompare(b, 'ru'),
  );
  return `<fieldset><legend>${title}</legend>${values.map((v) => `<label class="check"><input type="checkbox" name="${field}" value="${v}" ${!selected.length || selected.includes(v) ? 'checked' : ''}>${v}</label>`).join('')}</fieldset>`;
}

export function catalogPage(goods, state) {
  const filters = state.filters;
  return `<p class="crumb"><a href="#home">Главная</a> / Каталог</p><h1>Каталог товаров</h1>
    <div class="catalog-layout"><section><div class="toolbar"><span class="matches"></span><label>Сортировка
    <select name="sort">${[
      ['released-desc', 'Сначала новые'],
      ['released-asc', 'Сначала старые'],
      ['price-asc', 'Сначала дешевле'],
      ['price-desc', 'Сначала дороже'],
      ['popularity-desc', 'Сначала популярные'],
      ['popularity-asc', 'Сначала менее популярные'],
    ]
      .map(
        ([v, t]) =>
          `<option value="${v}" ${v === state.sort ? 'selected' : ''}>${t}</option>`,
      )
      .join('')}</select></label></div>
    <div class="results"></div></section><aside class="panel filters"><h2>Фильтры</h2><form data-filter>
    <fieldset><legend>Цена, ₽</legend><div class="price-fields"><label>От<input name="min" type="number" min="0" step="any" value="${filters.min}"></label><label>До<input name="max" type="number" min="0" step="any" value="${filters.max}"></label></div></fieldset>
    ${group(goods, 'category', 'Тип товара', filters.category)}${group(goods, 'color', 'Цвет', filters.color)}
    <button type="submit" class="primary">Показать</button><button type="button" class="secondary" data-reset>Сбросить фильтры</button></form></aside></div>`;
}

export function showResults(goods, cart, state) {
  const {filters, sort, page} = state;
  const [key, dir] = sort.split('-');
  const matches = goods.filter(
    (p) =>
      (!filters.category.length || filters.category.includes(p.category)) &&
      (!filters.color.length || filters.color.includes(p.color)) &&
      (!filters.min || p.price >= Number(filters.min)) &&
      (!filters.max || p.price <= Number(filters.max)),
  );
  matches.sort((a, b) => {
    const order =
      typeof a[key] === 'string'
        ? a[key].localeCompare(b[key])
        : a[key] - b[key];
    return (dir === 'asc' ? order : -order) || a.id - b.id;
  });
  document.querySelector('.matches').textContent = `Товаров: ${matches.length}`;
  const total = Math.ceil(matches.length / pageSize);
  const pageButton = (n) =>
    `<button type="button" data-page="${n}" aria-label="Страница ${n}" ${n === page ? 'aria-current="page"' : ''}>${n}</button>`;
  const first = Math.max(1, Math.min(page - 1, total - 3));
  const buttons = [];
  if (first > 1) {
    buttons.push(pageButton(1));
  }
  if (first > 2) {
    buttons.push('<span>…</span>');
  }
  for (let n = first; n <= Math.min(first + 2, total); n++) {
    buttons.push(pageButton(n));
  }
  if (total > 3) {
    buttons.push('<span>…</span>', pageButton(total));
  }
  document.querySelector('.results').innerHTML = matches.length
    ? `<div class="grid">${matches
        .slice((page - 1) * pageSize, page * pageSize)
        .map((p) => card(p, cart, true))
        .join(
          '',
        )}</div><nav class="pages" aria-label="Страницы каталога">${buttons.join('')}</nav>`
    : '<p class="panel empty">Товары по вашему запросу не найдены.</p>';
}
