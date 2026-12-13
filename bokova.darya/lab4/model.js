function cleanName(value) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error('Введите непустое имя или название.');
  }
  return value.trim();
}

export class Channel {
  constructor(id, name, subscribers = []) {
    if (!Number.isSafeInteger(id) || id < 1 || !Array.isArray(subscribers)) {
      throw new Error('Некорректные данные канала.');
    }
    this.id = id;
    this.name = cleanName(name);
    this.subscribers = [...new Set(subscribers.map(cleanName))];
  }

  addSubscriber(name) {
    const subscriber = cleanName(name);
    if (this.subscribers.includes(subscriber)) {
      throw new Error('Этот подписчик уже есть в канале.');
    }
    this.subscribers.push(subscriber);
  }

  removeSubscriber(name) {
    const index = this.subscribers.indexOf(cleanName(name));
    if (index < 0) {
      throw new Error('Подписчик не найден.');
    }
    this.subscribers.splice(index, 1);
  }

  get subscriberCount() {
    return this.subscribers.length;
  }
}

// 4.2. Ключ группы — точное число подписчиков, значение — массив каналов.
export function groupChannelsBySubscriberCount(channels) {
  const groups = new Map();
  for (const item of channels) {
    const count = item.subscriberCount;
    if (!groups.has(count)) {
      groups.set(count, []);
    }
    groups.get(count).push(item);
  }
  return groups;
}

export function getUniqueSubscribers(channels) {
  return [...new Set(channels.flatMap((item) => item.subscribers))];
}

export function findChannelsBySubscriber(channels, name) {
  return channels.filter((item) => item.subscribers.includes(name.trim()));
}

export function groupSubscribersByChannel(channels) {
  const groups = new Map();
  for (const item of channels) {
    for (const subscriber of item.subscribers) {
      if (!groups.has(subscriber)) {
        groups.set(subscriber, []);
      }
      groups.get(subscriber).push(item);
    }
  }
  return groups;
}

export function findLargestChannels(channels) {
  if (channels.length === 0) {
    return [];
  }
  const maximum = channels.reduce(
    (max, item) => Math.max(max, item.subscriberCount),
    0,
  );
  return channels.filter((item) => item.subscriberCount === maximum);
}
