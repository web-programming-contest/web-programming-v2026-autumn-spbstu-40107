import React, {useEffect, useMemo, useState} from 'react';
import {api} from '../api/client';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';

const ITEMS_PER_PAGE = 6;

export default function CatalogPage() {
  const [goods, setGoods] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);

  const [sortBy, setSortBy] = useState('new');

  const [draftPriceFrom, setDraftPriceFrom] = useState('');
  const [draftPriceTo, setDraftPriceTo] = useState('');
  const [draftCategories, setDraftCategories] = useState([]);
  const [draftColors, setDraftColors] = useState([]);

  const [appliedFilters, setAppliedFilters] = useState({
    priceFrom: '',
    priceTo: '',
    categories: [],
    colors: [],
  });

  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    api
      .getGoods()
      .then(setGoods)
      .catch(() => setGoods([]));
  }, []);

  const allCategories = useMemo(
    () => Array.from(new Set(goods.map((g) => g.category))),
    [goods],
  );

  const allColors = useMemo(
    () => Array.from(new Set(goods.map((g) => g.color))),
    [goods],
  );

  const toggleItem = (list, setList, value) => {
    setList((prev) =>
      prev.includes(value)
        ? prev.filter((item) => item !== value)
        : [...prev, value],
    );
  };

  const handleApplyFilters = (e) => {
    e.preventDefault();
    setAppliedFilters({
      priceFrom: draftPriceFrom,
      priceTo: draftPriceTo,
      categories: draftCategories,
      colors: draftColors,
    });
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setDraftPriceFrom('');
    setDraftPriceTo('');
    setDraftCategories([]);
    setDraftColors([]);
    setAppliedFilters({
      priceFrom: '',
      priceTo: '',
      categories: [],
      colors: [],
    });
    setCurrentPage(1);
  };

  const filteredAndSorted = useMemo(() => {
    const minP =
      appliedFilters.priceFrom !== '' ? Number(appliedFilters.priceFrom) : null;
    const maxP =
      appliedFilters.priceTo !== '' ? Number(appliedFilters.priceTo) : null;

    const filtered = goods.filter((item) => {
      if (minP !== null && !Number.isNaN(minP) && item.price < minP) {
        return false;
      }
      if (maxP !== null && !Number.isNaN(maxP) && item.price > maxP) {
        return false;
      }
      if (
        appliedFilters.categories.length > 0 &&
        !appliedFilters.categories.includes(item.category)
      ) {
        return false;
      }
      if (
        appliedFilters.colors.length > 0 &&
        !appliedFilters.colors.includes(item.color)
      ) {
        return false;
      }
      return true;
    });

    const sorted = [...filtered];
    switch (sortBy) {
      case 'new':
        sorted.sort((a, b) => Number(b.isNew) - Number(a.isNew));
        break;
      case 'popular':
        sorted.sort((a, b) => b.rating - a.rating);
        break;
      case 'price_asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price_desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      default:
        break;
    }
    return sorted;
  }, [goods, appliedFilters, sortBy]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSorted.length / ITEMS_PER_PAGE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedGoods = filteredAndSorted.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE,
  );

  // Логика пагинации по п. 4.4.3: если страниц > 3, выводим 1, 2, 3, ..., N
  const renderPagination = () => {
    if (totalPages <= 1) {
      return null;
    }

    const pages =
      totalPages > 3
        ? [1, 2, 3, '...', totalPages]
        : Array.from({length: totalPages}, (_, idx) => idx + 1);

    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          marginTop: 32,
        }}
      >
        {safePage > 1 && (
          <button
            type="button"
            className="stepper-btn"
            onClick={() => setCurrentPage((p) => p - 1)}
          >
            ‹
          </button>
        )}

        {pages.map((p, idx) =>
          p === '...' ? (
            <span
              key={`dots-${idx}`}
              style={{padding: '0 6px', color: 'var(--color-text-muted)'}}
            >
              ...
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => setCurrentPage(p)}
              style={{
                minWidth: 36,
                height: 36,
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 600,
                background:
                  safePage === p ? 'var(--color-blue)' : 'var(--color-surface)',
                color: safePage === p ? '#ffffff' : 'var(--color-text)',
              }}
            >
              {p}
            </button>
          ),
        )}

        {safePage < totalPages && (
          <button
            type="button"
            className="stepper-btn"
            onClick={() => setCurrentPage((p) => p + 1)}
          >
            ›
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="container" style={{paddingTop: 32}}>
      <h1 className="h24" style={{marginBottom: 20}}>
        Каталог товаров
      </h1>

      {/* Чипсы сортировки над карточками */}
      <div style={{display: 'flex', gap: 10, marginBottom: 24}}>
        {[
          {id: 'new', label: 'Новые'},
          {id: 'popular', label: 'Популярные'},
          {id: 'price_asc', label: 'Подешевле'},
          {id: 'price_desc', label: 'Подороже'},
        ].map((chip) => {
          const active = sortBy === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => {
                setSortBy(chip.id);
                setCurrentPage(1);
              }}
              style={{
                padding: '8px 16px',
                borderRadius: 'var(--radius-pill)',
                border: 'none',
                cursor: 'pointer',
                fontSize: 14,
                fontWeight: 500,
                background: active
                  ? 'var(--color-blue)'
                  : 'var(--color-surface)',
                color: active ? '#ffffff' : 'var(--color-text)',
              }}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Основная сетка: слева товары (3 в ряд), справа панель фильтров */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 270px',
          gap: 28,
          alignItems: 'start',
        }}
      >
        <div>
          {paginatedGoods.length === 0 ? (
            <div
              style={{
                background: 'var(--color-surface)',
                borderRadius: 'var(--radius-lg)',
                padding: 48,
                textAlign: 'center',
                color: 'var(--color-text-muted)',
              }}
            >
              Товары по вашему запросу не найдены
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 18,
              }}
            >
              {paginatedGoods.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onOpenModal={setSelectedProduct}
                />
              ))}
            </div>
          )}

          {renderPagination()}
        </div>

        {/* Блок фильтров справа */}
        <form
          onSubmit={handleApplyFilters}
          style={{
            background: '#ffffff',
            border: '1px solid #eef1f6',
            borderRadius: 'var(--radius-lg)',
            padding: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
          }}
        >
          <div>
            <div className="h16" style={{marginBottom: 10}}>
              Цена, ₽
            </div>
            <div
              style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10}}
            >
              <div className="field-group">
                <span
                  className="p12"
                  style={{color: 'var(--color-text-muted)'}}
                >
                  От
                </span>
                <input
                  type="number"
                  min="0"
                  className="input-control"
                  style={{width: '100%'}}
                  placeholder="2000"
                  value={draftPriceFrom}
                  onChange={(e) => setDraftPriceFrom(e.target.value)}
                />
              </div>
              <div className="field-group">
                <span
                  className="p12"
                  style={{color: 'var(--color-text-muted)'}}
                >
                  До
                </span>
                <input
                  type="number"
                  min="0"
                  className="input-control"
                  style={{width: '100%'}}
                  placeholder="170000"
                  value={draftPriceTo}
                  onChange={(e) => setDraftPriceTo(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div>
            <div className="h16" style={{marginBottom: 10}}>
              Тип товара
            </div>
            <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
              {allCategories.map((cat) => (
                <label key={cat} className="check-label">
                  <input
                    type="checkbox"
                    checked={draftCategories.includes(cat)}
                    onChange={() =>
                      toggleItem(draftCategories, setDraftCategories, cat)
                    }
                  />
                  <span>{cat}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <div className="h16" style={{marginBottom: 10}}>
              Цвет
            </div>
            <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
              {allColors.map((color) => (
                <label key={color} className="check-label">
                  <input
                    type="checkbox"
                    checked={draftColors.includes(color)}
                    onChange={() =>
                      toggleItem(draftColors, setDraftColors, color)
                    }
                  />
                  <span>{color}</span>
                </label>
              ))}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              marginTop: 4,
            }}
          >
            <button type="submit" className="btn btn-blue" style={{flex: 1}}>
              Показать
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={handleResetFilters}
            >
              Сбросить
            </button>
          </div>
        </form>
      </div>

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
}
