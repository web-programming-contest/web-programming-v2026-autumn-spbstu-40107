import {card} from './components.js';
const pageSize = 6;
const sortFields = {
  released: 'По новизне',
  popularity: 'По популярности',
  price: 'По цене',
};
export function defaultFilters() {
  return {min: '', max: '', category: [], color: []};
}

function group(goods, field, title, selected) {
  const values = [...new Set(goods.map((p) => p[field]))].sort((a, b) =>
    a.localeCompare(b, 'ru'),
  );
  return `<fieldset><legend>${title}</legend>${values.map((v) => `<label class="check"><input type="checkbox" name="${field}" value="${v}" ${!selected.length || selected.includes(v) ? 'checked' : ''}>${field === 'color' ? `<span class="swatch" data-color="${v}"></span>` : ''}${v}</label>`).join('')}</fieldset>`;
}

export function catalogPage(goods, state) {
  const filters = state.filters;
  const prices = goods.map((p) => p.price);
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  return `<div class="page-heading"><h1>Каталог товаров</h1><span class="matches" aria-live="polite"></span></div>
    <div class="toolbar" role="group" aria-label="Сортировка">${Object.entries(
      sortFields,
    )
      .map(
        ([key, label]) =>
          `<button type="button" data-sort="${key}">${label}<span aria-hidden="true"></span></button>`,
      )
      .join('')}</div>
    <div class="catalog-layout"><section class="results" aria-label="Товары"></section><aside class="filters"><h2 class="visually-hidden">Фильтры</h2><button type="button" class="filter-toggle secondary" aria-expanded="false" aria-controls="catalog-filters">Фильтры</button><form data-filter id="catalog-filters">
    <fieldset><legend>Цена, ₽</legend><div class="price-fields"><label>От<input name="min" type="number" min="0" step="any" placeholder="${low}" value="${filters.min}"></label><label>До<input name="max" type="number" min="0" step="any" placeholder="${high}" value="${filters.max}"></label></div>
    <div class="price-range"><input type="range" data-bound="min" min="${low}" max="${high}" value="${filters.min || low}" aria-label="Минимальная цена"><input type="range" data-bound="max" min="${low}" max="${high}" value="${filters.max || high}" aria-label="Максимальная цена"></div></fieldset>
    ${group(goods, 'category', 'Тип товара', filters.category)}${group(goods, 'color', 'Цвет', filters.color)}
    <button type="submit" class="primary">Показать</button><button type="button" class="secondary" data-reset>Сбросить фильтры</button></form></aside></div>`;
}

export function showResults(goods, cart, state) {
  const {filters, sort, page} = state;
  const [key, dir] = sort.split('-');
  document.querySelectorAll('[data-sort]').forEach((button) => {
    const active = button.dataset.sort === key;
    button.setAttribute('aria-pressed', String(active));
    button.setAttribute(
      'aria-label',
      active
        ? `${sortFields[key]}, по ${dir === 'asc' ? 'возрастанию' : 'убыванию'}`
        : sortFields[button.dataset.sort],
    );
    button.querySelector('span').textContent = active
      ? dir === 'asc'
        ? ' ↑'
        : ' ↓'
      : '';
  });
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
