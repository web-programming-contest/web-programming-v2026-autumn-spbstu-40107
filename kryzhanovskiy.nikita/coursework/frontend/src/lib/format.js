const priceFormatter = new Intl.NumberFormat('ru-RU');

export function formatPrice(value) {
  return `${priceFormatter.format(value)} ₽`;
}

export function formatRating(value) {
  return Number.isInteger(value)
    ? String(value)
    : value.toFixed(1).replace('.', ',');
}

export function pluralize(count, one, few, many) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) {
    return one;
  }
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return few;
  }
  return many;
}

export function itemsLabel(count) {
  return `${count} ${pluralize(count, 'товар', 'товара', 'товаров')}`;
}

export function formatDate(isoDate) {
  const date = new Date(isoDate);
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function phoneDigits(value) {
  return String(value ?? '').replace(/\D/g, '');
}
