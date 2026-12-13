import {
  Channel,
  groupChannelsBySubscriberCount,
  getUniqueSubscribers,
  findChannelsBySubscriber,
  groupSubscribersByChannel,
  findLargestChannels,
} from './model.js';

const byId = (id) => document.getElementById(id);
const storageKey = 'chastota.channels.v1';

function demoChannels() {
  return [
    new Channel(1, 'Веб-разработка', ['Анна', 'Дарья', 'Илья']),
    new Channel(2, 'Дизайн среды', ['Дарья', 'Марк']),
    new Channel(3, 'Город в кадре', ['Анна', 'Лев', 'Софья']),
    new Channel(4, 'Мир звука', ['Марк']),
    new Channel(5, 'Книжный клуб', ['Софья', 'Илья']),
    new Channel(6, 'Наука рядом'),
  ];
}

function loadChannels() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === null) {
      return demoChannels();
    }
    // JSON хранит только поля. Конструктор восстанавливает методы и геттер.
    const restored = JSON.parse(saved).map(
      (item) => new Channel(item.id, item.name, item.subscribers),
    );
    if (new Set(restored.map((item) => item.id)).size !== restored.length) {
      throw new Error('Повторяющиеся номера каналов');
    }
    return restored;
  } catch {
    byId('status').textContent =
      'Не удалось загрузить сохранённые каналы. Открыты учебные примеры.';
    return demoChannels();
  }
}

let channels = loadChannels();
let edit;
let busy = false;

function node(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) {
    el.textContent = text;
  }
  if (className) {
    el.className = className;
  }
  return el;
}

function actionButton(label, className, action, description) {
  const button = node('button', label, className);
  button.type = 'button';
  if (description) {
    button.setAttribute('aria-label', description);
    button.title = description;
  }
  button.addEventListener('click', action);
  return button;
}

function channelCard(item) {
  const card = node('article', undefined, 'card');
  card.dataset.testid = 'entity-card';
  const heading = node('h2', item.name);
  const count = node('p', `Количество подписчиков: ${item.subscriberCount}`);
  const list = node('ul');
  for (const name of item.subscribers) {
    const row = node('li', name);
    row.append(
      actionButton(
        '×',
        'btn remove',
        () => openEditor('removeSubscriber', item, name),
        `Удалить подписчика «${name}»`,
      ),
    );
    list.append(row);
  }
  const footer = node('div', undefined, 'card-actions');
  const remove = actionButton('Удалить канал', 'btn btn-cancel', () =>
    update(() => {
      channels = channels.filter((ch) => ch.id !== item.id);
    }),
  );
  remove.dataset.testid = 'delete-entity';
  footer.append(
    actionButton('Добавить подписчика', 'btn btn-ok', () =>
      openEditor('addSubscriber', item),
    ),
    remove,
  );
  card.append(
    heading,
    count,
    item.subscriberCount ? list : node('p', 'Пока нет подписчиков.'),
    footer,
  );
  return card;
}

function renderAnalytics() {
  const result = byId('results');
  result.replaceChildren();
  const op = byId('operation').value;
  byId('search-box').hidden = op !== 'search';
  const names = getUniqueSubscribers(channels).sort((a, b) =>
    a.localeCompare(b, 'ru'),
  );
  byId('names').replaceChildren(...names.map((name) => node('option', name)));
  function row(label, value) {
    const line = node('div', undefined, 'result-row');
    line.append(node('strong', label), node('span', value));
    result.append(line);
  }
  const titles = (items) => items.map((item) => item.name).join(', ');
  switch (op) {
    case 'counts':
      for (const [count, items] of [
        ...groupChannelsBySubscriberCount(channels),
      ].sort(([a], [b]) => a - b)) {
        row(`Подписчиков · ${count}`, titles(items));
      }
      break;
    case 'unique':
      if (names.length) {
        row(`Всего · ${names.length}`, names.join(', '));
      }
      break;
    case 'search': {
      const query = byId('query').value.trim();
      const found = findChannelsBySubscriber(channels, query);
      if (found.length) {
        row(query, titles(found));
      } else {
        result.append(
          node(
            'p',
            query
              ? 'Каналы не найдены.'
              : 'Введите имя целиком или выберите его из списка.',
            'muted',
          ),
        );
      }
      break;
    }
    case 'subscriptions':
      for (const [name, items] of groupSubscribersByChannel(channels)) {
        row(name, titles(items));
      }
      break;
    case 'maximum': {
      const leaders = findLargestChannels(channels);
      if (leaders.length) {
        row(`Максимум · ${leaders[0].subscriberCount}`, titles(leaders));
      }
      break;
    }
  }
  if (!result.childElementCount) {
    result.append(
      node(
        'p',
        channels.length ? 'Пока нет подписчиков.' : 'Пока нет каналов.',
        'muted',
      ),
    );
  }
}

function render() {
  byId('summary').textContent = `Каналов — ${
    channels.length
  } · Уникальных подписчиков — ${getUniqueSubscribers(channels).length}`;
  byId('catalog').replaceChildren(...channels.map(channelCard));
  if (!channels.length) {
    byId('catalog').append(node('p', 'Добавьте первый канал.', 'muted'));
  }
  renderAnalytics();
}

function openEditor(type, item, name = '') {
  if (busy) {
    return;
  }
  edit = {type, item, name};
  const adding = type === 'addSubscriber';
  byId('dialog-title').textContent = adding
    ? 'Добавить подписчика'
    : 'Подтверждение';
  byId('context').textContent = adding
    ? item.name
    : `Удалить подписчика «${name}» из канала «${item.name}»?`;
  byId('entry').hidden = !adding;
  byId('value').disabled = !adding;
  byId('value').value = '';
  byId('submit').textContent = adding ? 'Добавить' : 'OK';
  byId('error').textContent = '';
  byId('editor').showModal();
  (adding ? byId('value') : byId('cancel')).focus();
}

async function update(change, errorBox = byId('status')) {
  if (busy) {
    return false;
  }
  busy = true;
  errorBox.textContent = '';
  try {
    await new Promise((resolve) => setTimeout(resolve, 300));
    change();
    render();
    try {
      localStorage.setItem(storageKey, JSON.stringify(channels));
      byId('status').textContent = 'Изменения сохранены.';
    } catch {
      byId('status').textContent =
        'Изменения внесены только в этой вкладке. Хранилище недоступно.';
    }
    return true;
  } catch (error) {
    errorBox.textContent = error.message;
    return false;
  } finally {
    busy = false;
  }
}

byId('create-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const id = byId('channel-id').valueAsNumber;
  const name = byId('channel-name').value;
  const created = await update(() => {
    if (channels.some((item) => item.id === id)) {
      throw new Error('Этот номер уже занят.');
    }
    channels.push(new Channel(id, name));
  });
  if (created) {
    form.reset();
  }
});

byId('edit-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (busy) {
    return;
  }
  const value = byId('value').value;
  byId('submit').disabled = true;
  const changed = await update(() => {
    if (edit.type === 'addSubscriber') {
      edit.item.addSubscriber(value);
    } else {
      edit.item.removeSubscriber(edit.name);
    }
  }, byId('error'));
  byId('submit').disabled = false;
  if (changed) {
    byId('editor').close();
  }
});

byId('editor').addEventListener('cancel', (event) => {
  if (busy) {
    event.preventDefault();
  }
});
byId('cancel').addEventListener('click', () => {
  if (!busy) {
    byId('editor').close();
  }
});
byId('operation').addEventListener('change', renderAnalytics);
byId('query').addEventListener('input', renderAnalytics);
render();
