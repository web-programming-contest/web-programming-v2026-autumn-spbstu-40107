export function pageNumbers(total, current) {
  const numbers = [...new Set([1, 2, 3, current, total])]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);
  return numbers.flatMap((page, index) =>
    index && page - numbers[index - 1] > 1 ? ['…', page] : [page],
  );
}

export function formatPrice(value) {
  return `${value.toLocaleString('ru-RU')} ₽`;
}
