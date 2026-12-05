import {
  ClothingItem,
  SIZES,
  findItemsAboveColorCount,
  findItemsByColor,
  getUniqueColors,
  groupItemsByColorCount,
  groupItemsBySize,
} from './model.js';

const STORAGE_KEY = 'endovitskiy-lab4-clothing';
const DELAY_MS = 400;

const SEED = [
  {
    id: 1,
    name: 'Футболка базовая',
    size: 'M',
    colors: ['белый', 'чёрный', 'синий'],
  },
  {id: 2, name: 'Худи оверсайз', size: 'L', colors: ['серый', 'чёрный']},
  {id: 3, name: 'Джинсовая куртка', size: 'XL', colors: ['синий']},
  {id: 4, name: 'Поло', size: 'S', colors: []},
];

const form = document.querySelector('[data-testid="entity-form"]');
const list = document.querySelector('[data-testid="entity-list"]');
const statusLine = document.querySelector('.status');
const catalogCount = document.querySelector('.catalog-count');
const stats = document.querySelector('.stats');
const filterColor = document.querySelector('#filter-color');
const filterCount = document.querySelector('#filter-count');

let items = loadItems();
const busyIds = new Set();

// ---------- Хранилище ----------

function toItem(data) {
  return new ClothingItem(data.id, data.name, data.size, data.colors);
}

function loadItems() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return SEED.map(toItem);
    }
    return JSON.parse(raw).map(toItem);
  } catch {
    return SEED.map(toItem);
  }
}

function saveItems() {
  const data = items.map(({id, name, size, colors}) => ({
    id,
    name,
    size,
    colors,
  }));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// ---------- Асинхронность ----------

function delay(action) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        resolve(action());
      } catch (error) {
        reject(error);
      }
    }, DELAY_MS);
  });
}

function markBusy(id) {
  busyIds.add(id);
  const card = list.querySelector(`[data-id="${id}"]`);
  if (card) {
    card.classList.add('card-busy');
    for (const control of card.querySelectorAll('button, input')) {
      control.disabled = true;
    }
  }
}

async function runOnItem(id, action) {
  markBusy(id);
  try {
    await delay(action);
    saveItems();
  } catch (error) {
    showStatus(error.message, true);
  } finally {
    busyIds.delete(id);
    render();
  }
}

function showStatus(message, isError = false) {
  statusLine.textContent = message;
  statusLine.classList.toggle('status-error', isError);
}

// ---------- Операции ----------

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const id = Number(data.get('id'));
  const name = String(data.get('name')).trim();
  const size = String(data.get('size'));

  if (!Number.isInteger(id) || id < 1) {
    showStatus('ID должен быть целым положительным числом.', true);
    return;
  }
  if (items.some((item) => item.id === id)) {
    showStatus(`Товар с ID ${id} уже существует.`, true);
    return;
  }
  if (name === '') {
    showStatus('Введите название товара.', true);
    return;
  }
  if (!SIZES.includes(size)) {
    showStatus('Выберите размер из списка.', true);
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  showStatus('Добавление…');

  await delay(() => {
    items.push(new ClothingItem(id, name, size));
  });
  saveItems();
  render();

  form.reset();
  submitButton.disabled = false;
  showStatus(`Товар «${name}» добавлен.`);
});

function deleteItem(id) {
  const item = items.find((entry) => entry.id === id);
  runOnItem(id, () => {
    items = items.filter((entry) => entry.id !== id);
    showStatus(`Товар «${item.name}» удалён.`);
  });
}

function addColor(id, color) {
  runOnItem(id, () => {
    const item = items.find((entry) => entry.id === id);
    if (item.colors.includes(color)) {
      throw new Error(`Цвет «${color}» уже есть у товара «${item.name}».`);
    }
    item.addColor(color);
    showStatus(`Цвет «${color}» добавлен.`);
  });
}

function removeColor(id, color) {
  runOnItem(id, () => {
    items.find((entry) => entry.id === id).removeColor(color);
    showStatus(`Цвет «${color}» удалён.`);
  });
}

list.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) {
    return;
  }
  const id = Number(button.closest('[data-id]').dataset.id);
  if (button.dataset.action === 'delete') {
    deleteItem(id);
  } else if (button.dataset.action === 'remove-color') {
    removeColor(id, button.dataset.color);
  }
});

list.addEventListener('submit', (event) => {
  event.preventDefault();
  const colorForm = event.target;
  const id = Number(colorForm.closest('[data-id]').dataset.id);
  const color = colorForm.elements.color.value.trim();
  if (color === '') {
    showStatus('Введите название цвета.', true);
    return;
  }
  addColor(id, color);
});

filterColor.addEventListener('input', renderStats);
filterCount.addEventListener('input', renderStats);
window.addEventListener('pagehide', saveItems);

// ---------- Отрисовка ----------

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
}

function createButton(text, className, action) {
  const button = createElement('button', className, text);
  button.type = 'button';
  button.dataset.action = action;
  return button;
}

function createCard(item) {
  const busy = busyIds.has(item.id);
  const card = createElement('article', busy ? 'card card-busy' : 'card');
  card.dataset.testid = 'entity-card';
  card.dataset.id = String(item.id);

  const header = createElement('header', 'card-header');
  header.append(
    createElement('h3', 'card-title', item.name),
    createElement('span', 'card-size', item.size),
  );

  const meta = createElement(
    'p',
    'card-meta',
    `ID: ${item.id} · Цветов: ${item.colorsCount}`,
  );

  const colors = createElement('ul', 'chips');
  if (item.colorsCount === 0) {
    colors.append(createElement('li', 'chips-empty', 'Цвета не добавлены'));
  }
  for (const color of item.colors) {
    const chip = createElement('li', 'chip');
    const remove = createButton('×', 'chip-remove', 'remove-color');
    remove.dataset.color = color;
    remove.title = 'Удалить цвет';
    remove.setAttribute('aria-label', `Удалить цвет ${color}`);
    remove.disabled = busy;
    chip.append(createElement('span', '', color), remove);
    colors.append(chip);
  }

  const colorForm = createElement('form', 'color-form');
  const colorInput = createElement('input', 'field-input');
  colorInput.name = 'color';
  colorInput.placeholder = 'Новый цвет';
  colorInput.maxLength = 30;
  colorInput.setAttribute('aria-label', `Новый цвет для товара ${item.name}`);
  colorInput.disabled = busy;
  const addButton = createElement('button', 'button', 'Добавить цвет');
  addButton.type = 'submit';
  addButton.disabled = busy;
  colorForm.append(colorInput, addButton);

  const deleteButton = createButton(
    'Удалить товар',
    'button button-danger card-delete',
    'delete',
  );
  deleteButton.dataset.testid = 'delete-entity';
  deleteButton.disabled = busy;

  card.append(header, meta, colors, colorForm, deleteButton);
  return card;
}

function names(entries) {
  return entries.length > 0 ? entries.map((item) => item.name).join(', ') : '—';
}

function addStat(term, description) {
  stats.append(
    createElement('dt', 'stats-term', term),
    createElement('dd', 'stats-value', description),
  );
}

function renderStats() {
  stats.replaceChildren();

  const uniqueColors = getUniqueColors(items);
  addStat(
    'Уникальные цвета',
    uniqueColors.length > 0 ? uniqueColors.join(', ') : '—',
  );

  const bySize = groupItemsBySize(items);
  addStat(
    'По размерам',
    SIZES.filter((size) => bySize.has(size))
      .map((size) => `${size}: ${bySize.get(size).length}`)
      .join(' · ') || '—',
  );

  const byCount = groupItemsByColorCount(items);
  addStat(
    'По числу цветов',
    [...byCount.keys()]
      .sort((a, b) => a - b)
      .map((count) => `${count} — ${names(byCount.get(count))}`)
      .join('; ') || '—',
  );

  const color = filterColor.value.trim();
  addStat(
    color ? `В цвете «${color}»` : 'В цвете…',
    color ? names(findItemsByColor(items, color)) : 'введите цвет в фильтре',
  );

  const count = Math.max(0, Number(filterCount.value) || 0);
  addStat(`Больше ${count} цв.`, names(findItemsAboveColorCount(items, count)));
}

function render() {
  list.replaceChildren(...items.map(createCard));
  if (items.length === 0) {
    list.append(
      createElement('p', 'empty', 'Товаров пока нет — добавьте первый.'),
    );
  }
  catalogCount.textContent = `(${items.length})`;
  renderStats();
}

render();
