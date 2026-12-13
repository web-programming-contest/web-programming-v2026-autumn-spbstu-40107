const PAGE_SIZE = 9;

function filterOptions(goods, key) {
  return [...new Set(goods.map((product) => product[key]))].sort((a, b) =>
    a.localeCompare(b, 'ru'),
  );
}

export function getCatalogPage(goods, query) {
  const {
    page = '1',
    sortBy = 'createdAt',
    direction = 'desc',
    priceFrom = '',
    priceTo = '',
    type = [],
    color = [],
  } = query;

  const requestedPage = Number(page);
  const minimum = priceFrom === '' ? 0 : Number(priceFrom);
  const maximum = priceTo === '' ? Infinity : Number(priceTo);

  if (
    typeof page !== 'string' ||
    !Number.isSafeInteger(requestedPage) ||
    requestedPage < 1 ||
    !['createdAt', 'popularity', 'price'].includes(sortBy) ||
    !['asc', 'desc'].includes(direction) ||
    typeof priceFrom !== 'string' ||
    typeof priceTo !== 'string' ||
    !Number.isFinite(minimum) ||
    (priceTo !== '' && !Number.isFinite(maximum)) ||
    minimum < 0 ||
    maximum < minimum
  ) {
    return null;
  }

  const types = [type].flat();
  const colors = [color].flat();
  const filtered = goods.filter(
    (product) =>
      product.price >= minimum &&
      product.price <= maximum &&
      (!types.length || types.includes(product.type)) &&
      (!colors.length || colors.includes(product.color)),
  );

  filtered.sort((a, b) => {
    const difference =
      sortBy === 'createdAt'
        ? a.createdAt.localeCompare(b.createdAt)
        : a[sortBy] - b[sortBy];
    return (direction === 'asc' ? difference : -difference) || a.id - b.id;
  });

  const total = filtered.length;
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const currentPage = Math.min(requestedPage, totalPages) || 1;
  const start = (currentPage - 1) * PAGE_SIZE;

  return {
    items: filtered.slice(start, start + PAGE_SIZE),
    page: currentPage,
    total,
    totalPages,
    filterOptions: {
      types: filterOptions(goods, 'type'),
      colors: filterOptions(goods, 'color'),
    },
  };
}
