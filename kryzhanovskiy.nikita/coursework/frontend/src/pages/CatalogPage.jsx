import {useEffect, useMemo, useRef, useState} from 'react';
import {api} from '../api.js';
import ProductCard from '../components/ProductCard.jsx';
import ProductModal from '../components/ProductModal.jsx';
import {ChevronIcon} from '../components/Icons.jsx';
import {usePageTitle} from '../lib/usePageTitle.js';

const PAGE_SIZE = 9;

const SORT_OPTIONS = [
  {key: 'new', label: 'Новые', sort: 'new', order: 'desc'},
  {key: 'popular', label: 'Популярные', sort: 'popular', order: 'desc'},
  {key: 'cheap', label: 'Подешевле', sort: 'price', order: 'asc'},
  {key: 'expensive', label: 'Подороже', sort: 'price', order: 'desc'},
];

function paginationItems(pages) {
  if (pages <= 1) {
    return [];
  }
  if (pages <= 3) {
    return Array.from({length: pages}, (_, index) => index + 1);
  }
  return [1, 2, 3, 'ellipsis', pages];
}

export default function CatalogPage() {
  usePageTitle('Каталог товаров');
  const initialized = useRef(false);

  const [sortKey, setSortKey] = useState('new');
  const [page, setPage] = useState(1);
  const [draftCategories, setDraftCategories] = useState([]);
  const [draftColors, setDraftColors] = useState([]);
  const [applied, setApplied] = useState({
    categories: [],
    colors: [],
    priceMin: '',
    priceMax: '',
  });
  const [range, setRange] = useState({min: 0, max: 0, low: 0, high: 0});
  const [data, setData] = useState(null);
  const [facets, setFacets] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeProduct, setActiveProduct] = useState(null);

  const activeSort =
    SORT_OPTIONS.find((option) => option.key === sortKey) ?? SORT_OPTIONS[0];

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    api
      .goods({
        sort: activeSort.sort,
        order: activeSort.order,
        page,
        pageSize: PAGE_SIZE,
        categories: applied.categories,
        colors: applied.colors,
        priceMin: applied.priceMin,
        priceMax: applied.priceMax,
      })
      .then((response) => {
        if (controller.signal.aborted) {
          return;
        }
        setData(response);
        setFacets(response.facets);
        if (!initialized.current) {
          initialized.current = true;
          setRange({
            min: response.facets.minPrice,
            max: response.facets.maxPrice,
            low: response.facets.minPrice,
            high: response.facets.maxPrice,
          });
        }
      })
      .catch((requestError) => {
        if (controller.signal.aborted) {
          return;
        }
        setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [activeSort.sort, activeSort.order, applied, page]);

  const pageItems = useMemo(
    () => paginationItems(data?.pages ?? 1),
    [data?.pages],
  );

  const lowPercent =
    range.max > range.min
      ? ((range.low - range.min) / (range.max - range.min)) * 100
      : 0;
  const highPercent =
    range.max > range.min
      ? ((range.high - range.min) / (range.max - range.min)) * 100
      : 100;

  function toggleValue(value, list, setList) {
    setList(
      list.includes(value)
        ? list.filter((item) => item !== value)
        : [...list, value],
    );
  }

  function applyFilters(event) {
    event.preventDefault();
    setApplied({
      categories: draftCategories,
      colors: draftColors,
      priceMin: range.low,
      priceMax: range.high,
    });
    setPage(1);
  }

  function resetFilters() {
    setDraftCategories([]);
    setDraftColors([]);
    setApplied({categories: [], colors: [], priceMin: '', priceMax: ''});
    setRange((previous) => ({
      ...previous,
      low: previous.min,
      high: previous.max,
    }));
    setSortKey('new');
    setPage(1);
  }

  function handleLow(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) {
      return;
    }
    setRange((previous) => ({
      ...previous,
      low: Math.min(Math.max(Math.round(number), previous.min), previous.high),
    }));
  }

  function handleHigh(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) {
      return;
    }
    setRange((previous) => ({
      ...previous,
      high: Math.max(Math.min(Math.round(number), previous.max), previous.low),
    }));
  }

  function handleSort(nextKey) {
    setSortKey(nextKey);
    setPage(1);
  }

  return (
    <div className="catalog-page">
      <div className="container">
        <div className="page-heading">
          <h1 className="page-title">Каталог товаров</h1>
          {data ? (
            <span className="catalog-total">
              {data.total ? `Найдено: ${data.total}` : ''}
            </span>
          ) : null}
        </div>

        <div className="sort-row" role="group" aria-label="Сортировка товаров">
          {SORT_OPTIONS.map((option) => (
            <button
              key={option.key}
              className={`sort-link${sortKey === option.key ? ' is-active' : ''}`}
              type="button"
              onClick={() => handleSort(option.key)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="catalog-layout">
          <div className="catalog-results">
            {loading && !data ? (
              <div className="catalog-loading">
                <span className="spinner" aria-hidden="true" />
                <span>Загружаем товары…</span>
              </div>
            ) : null}

            {error ? (
              <div className="alert alert-error" role="alert">
                {error}
              </div>
            ) : null}

            {data && data.items.length ? (
              <div className={`product-grid${loading ? ' is-loading' : ''}`}>
                {data.items.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onOpen={setActiveProduct}
                  />
                ))}
              </div>
            ) : null}

            {data && !data.items.length && !loading ? (
              <div className="catalog-empty">
                <h2>Товары не найдены</h2>
                <p>
                  Попробуйте изменить фильтры или сбросить их — мы точно найдём
                  что-то подходящее.
                </p>
                <button
                  className="button button-primary"
                  type="button"
                  onClick={resetFilters}
                >
                  Сбросить фильтры
                </button>
              </div>
            ) : null}

            {data && data.pages > 1 ? (
              <nav className="pagination" aria-label="Страницы каталога">
                {pageItems.map((item, index) =>
                  item === 'ellipsis' ? (
                    <span
                      className="pagination-ellipsis"
                      key={`ellipsis-${index}`}
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      className={`pagination-page${data.page === item ? ' is-active' : ''}`}
                      type="button"
                      onClick={() => setPage(item)}
                      aria-current={data.page === item ? 'page' : undefined}
                    >
                      {item}
                    </button>
                  ),
                )}
                {data.page < data.pages ? (
                  <button
                    className="pagination-arrow"
                    type="button"
                    onClick={() => setPage(data.page + 1)}
                    aria-label="Следующая страница"
                  >
                    <ChevronIcon size={16} />
                  </button>
                ) : null}
              </nav>
            ) : null}
          </div>

          <aside className="filters" aria-label="Фильтры товаров">
            <form onSubmit={applyFilters}>
              <div className="filter-group">
                <h2 className="filter-title">Цена, ₽</h2>
                <div className="price-inputs">
                  <label>
                    <span>От</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={range.low}
                      min={range.min}
                      max={range.high}
                      onChange={(event) => handleLow(event.target.value)}
                      aria-label="Минимальная цена"
                    />
                  </label>
                  <label>
                    <span>До</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={range.high}
                      min={range.low}
                      max={range.max}
                      onChange={(event) => handleHigh(event.target.value)}
                      aria-label="Максимальная цена"
                    />
                  </label>
                </div>

                <div
                  className="range-slider"
                  style={{
                    '--range-low': `${lowPercent}%`,
                    '--range-high': `${highPercent}%`,
                  }}
                >
                  <div className="range-track" aria-hidden="true" />
                  <input
                    type="range"
                    min={range.min}
                    max={range.max}
                    value={range.low}
                    onChange={(event) => handleLow(event.target.value)}
                    aria-label="Ползунок минимальной цены"
                  />
                  <input
                    type="range"
                    min={range.min}
                    max={range.max}
                    value={range.high}
                    onChange={(event) => handleHigh(event.target.value)}
                    aria-label="Ползунок максимальной цены"
                  />
                </div>
              </div>

              <div className="filter-group">
                <h2 className="filter-title">Тип товара</h2>
                <div className="filter-options">
                  {(facets?.categories ?? []).map((category) => (
                    <label className="check-row" key={category}>
                      <input
                        type="checkbox"
                        checked={draftCategories.includes(category)}
                        onChange={() =>
                          toggleValue(
                            category,
                            draftCategories,
                            setDraftCategories,
                          )
                        }
                      />
                      <span>{category}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="filter-group">
                <h2 className="filter-title">Цвет</h2>
                <div className="filter-options">
                  {(facets?.colors ?? []).map((color) => (
                    <label className="check-row color-row" key={color}>
                      <input
                        type="checkbox"
                        checked={draftColors.includes(color)}
                        onChange={() =>
                          toggleValue(color, draftColors, setDraftColors)
                        }
                      />
                      <span
                        className="color-swatch"
                        data-color={color}
                        aria-hidden="true"
                      />
                      <span>{color}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="filter-actions">
                <button
                  className="button button-primary"
                  type="submit"
                  disabled={!facets}
                >
                  Показать
                </button>
                <button
                  className="reset-link"
                  type="button"
                  onClick={resetFilters}
                >
                  Сбросить
                </button>
              </div>
            </form>
          </aside>
        </div>
      </div>

      {activeProduct ? (
        <ProductModal
          product={activeProduct}
          onClose={() => setActiveProduct(null)}
        />
      ) : null}
    </div>
  );
}
