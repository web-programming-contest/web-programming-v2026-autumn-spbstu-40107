import {useState} from 'react';
import {navigate} from './router.js';
import {ProductCard, ProductModal, Status, useResource} from './shared.jsx';

function Carousel({mode, products, open}) {
  const [index, setIndex] = useState(0);
  const hits = mode === 'hit';
  const label = hits ? 'Хиты продаж' : 'Новинки';
  const visible = Array.from(
    {length: Math.min(3, products.length)},
    (_, n) => products[(index + n) % products.length],
  );
  const step = (n) =>
    setIndex((i) => (i + n + products.length) % products.length);
  return (
    <section className="carousel" aria-label={label}>
      <div className="carousel-caption">
        <img src={hits ? '/assets/flame.png' : '/assets/sparkles.png'} alt="" />
        <h2>{label}</h2>
        <p>
          {hits
            ? 'Тысячи покупателей уже одобрили эти товары. Самые популярные, проверенные и надежные гаджеты!'
            : 'Их только произвели — они уже у нас! Всё самое новое и свежее на рынке электроники.'}
        </p>
      </div>
      <div className="carousel-track">
        <button
          className="arrow prev"
          onClick={() => step(-1)}
          aria-label={`${label}: назад`}
        >
          ‹
        </button>
        {visible.map((p) => (
          <ProductCard key={p.id} product={p} mode={mode} open={open} />
        ))}
        <button
          className="arrow next"
          onClick={() => step(1)}
          aria-label={`${label}: вперёд`}
        >
          ›
        </button>
      </div>
    </section>
  );
}
export function Home({user}) {
  const featured = useResource('/featured');
  const [detail, setDetail] = useState(null);
  const open = (p) => (user ? setDetail(p) : navigate('/login'));
  const sortPriority = (list, first) =>
    [...list].sort((a, b) => {
      const rank = (p) =>
        first.includes(p.id) ? first.indexOf(p.id) : first.length;
      return rank(a) - rank(b);
    });
  return (
    <main className="wrap home">
      <h1 className="sr-only">Gadget Hub — магазин гаджетов</h1>
      <a href="#/catalog" className="hero">
        <img
          src="/assets/hero.webp"
          alt="Super Sale. Умный робот-друг Red Solution Reddy Air со скидкой 10 процентов за 27 990 рублей. Перейти в каталог"
        />
      </a>
      {featured.data ? (
        <>
          <Carousel
            mode="hit"
            products={sortPriority(
              featured.data.filter((p) => p.is_hit),
              [8, 7, 6],
            )}
            open={open}
          />
          <Carousel
            mode="new"
            products={sortPriority(
              featured.data.filter((p) => p.is_new),
              [2, 3, 4],
            )}
            open={open}
          />
        </>
      ) : (
        <Status resource={featured} />
      )}
      <section className="benefits">
        <h2>Преимущества</h2>
        <div className="three-cols">
          {[
            ['delivery', 'Утром заказали, вечером получили'],
            ['refund', 'С товаром что-то не так? Вернем деньги'],
            ['original', 'Только оригинальные товары'],
          ].map(([icon, label]) => (
            <div className="benefit-card" key={icon}>
              <img src={`/assets/${icon}.webp`} alt="" />
              <h3>{label}</h3>
            </div>
          ))}
        </div>
      </section>
      <section className="contacts">
        <h2>Работаем 24/7</h2>
        <div className="three-cols">
          <a href="tel:+78006783424">
            <img src="/assets/phone.png" alt="" />8 (800) 678-34-24
          </a>
          <a href="mailto:gadget@hub.ru">
            <img src="/assets/email.png" alt="" />
            gadget@hub.ru
          </a>
          <span>
            <img src="/assets/pin.png" alt="" />
            Санкт-Петербург, ул. Барочная, д. 7, корпус 2
          </span>
        </div>
      </section>
      {detail && (
        <ProductModal product={detail} close={() => setDetail(null)} />
      )}
    </main>
  );
}

const defaults = {min: '', max: '', category: [], color: []};
function Filters({goods, apply}) {
  const [draft, setDraft] = useState(defaults);
  const [error, setError] = useState('');
  function toggle(key, value) {
    const group = draft[key];
    setDraft({
      ...draft,
      [key]: group.includes(value)
        ? group.filter((x) => x !== value)
        : [...group, value],
    });
  }
  function submit(e) {
    e.preventDefault();
    if (draft.min && draft.max && +draft.min > +draft.max) {
      setError('Цена «от» должна быть меньше или равна цене «до».');
      return;
    }
    setError('');
    apply(draft);
  }
  const prices = goods.map((p) => p.price);
  return (
    <form className="filters" onSubmit={submit}>
      <fieldset>
        <legend>Цена, ₽</legend>
        <div className="range">
          {[
            ['min', 'От', Math.min(...prices)],
            ['max', 'До', Math.max(...prices)],
          ].map(([key, label, placeholder]) => (
            <label key={key}>
              {label}
              <input
                type="number"
                step="1"
                min="0"
                value={draft[key]}
                placeholder={placeholder}
                onChange={(e) => setDraft({...draft, [key]: e.target.value})}
              />
            </label>
          ))}
        </div>
        {error && <small className="error">{error}</small>}
      </fieldset>
      {[
        ['category', 'Тип товара'],
        ['color', 'Цвет'],
      ].map(([key, label]) => (
        <fieldset key={key}>
          <legend>{label}</legend>
          {[...new Set(goods.map((p) => p[key]))].map((value) => (
            <label className="check" key={value}>
              <input
                type="checkbox"
                checked={draft[key].includes(value)}
                onChange={() => toggle(key, value)}
              />
              {value}
            </label>
          ))}
        </fieldset>
      ))}
      <div className="filter-actions">
        <button className="primary">Показать</button>
        <button
          type="button"
          className="pink-link"
          onClick={() => {
            setError('');
            setDraft(defaults);
            apply(defaults);
          }}
        >
          Сбросить
        </button>
      </div>
    </form>
  );
}
const sorts = [
  ['released', -1, 'Новые'],
  ['popularity', -1, 'Популярные'],
  ['price', 1, 'Подешевле'],
  ['price', -1, 'Подороже'],
  ['released', 1, 'Сначала старые'],
  ['popularity', 1, 'Менее популярные'],
];
function pageNumbers(current, last) {
  if (last <= 3) {
    return Array.from({length: last}, (_, i) => i + 1);
  }
  const values =
    current <= 2
      ? [1, 2, 3, last]
      : current >= last - 1
        ? [1, last - 2, last - 1, last]
        : [1, current - 1, current, current + 1, last];
  const result = [];
  for (const n of [...new Set(values)]) {
    if (result.length && n - result.at(-1) > 1) {
      result.push('…');
    }
    result.push(n);
  }
  return result;
}
export function Catalog() {
  const resource = useResource('/goods');
  const [filter, setFilter] = useState(defaults);
  const [sort, setSort] = useState(0);
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState(null);
  const goods = resource.data || [];
  const [key, direction] = sorts[sort];
  const result = goods
    .filter(
      (p) =>
        (!filter.min || p.price >= +filter.min) &&
        (!filter.max || p.price <= +filter.max) &&
        (!filter.category.length || filter.category.includes(p.category)) &&
        (!filter.color.length || filter.color.includes(p.color)),
    )
    .sort(
      (a, b) =>
        (a[key] > b[key] ? 1 : a[key] < b[key] ? -1 : 0) * direction ||
        a.id - b.id,
    );
  const last = Math.ceil(result.length / 9);
  function go(n) {
    setPage(n);
    window.scrollTo(0, 0);
  }
  return (
    <main className="wrap catalog">
      <h1>Каталог товаров</h1>
      {!resource.data ? (
        <Status resource={resource} />
      ) : (
        <>
          <div className="sortbar" aria-label="Сортировка">
            {sorts.map(([, , label], i) => (
              <button
                key={label}
                aria-pressed={i === sort}
                onClick={() => {
                  setSort(i);
                  setPage(1);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="catalog-layout">
            <div>
              <div className="product-grid">
                {result.slice((page - 1) * 9, page * 9).map((p) => (
                  <ProductCard key={p.id} product={p} open={setDetail} />
                ))}
              </div>
              {!result.length && (
                <div className="empty-results">
                  <h2>Товары по вашему запросу не найдены</h2>
                  <p>Попробуйте изменить цену, тип товара или цвет.</p>
                </div>
              )}
              {last > 1 && (
                <nav className="pagination" aria-label="Страницы каталога">
                  {page > 1 && (
                    <button
                      aria-label="Предыдущая страница"
                      onClick={() => go(page - 1)}
                    >
                      ‹
                    </button>
                  )}
                  {pageNumbers(page, last).map((n, i) =>
                    n === '…' ? (
                      <span key={`gap${i}`}>…</span>
                    ) : (
                      <button
                        key={n}
                        aria-label={`Страница ${n}`}
                        aria-current={n === page ? 'page' : undefined}
                        onClick={() => go(n)}
                      >
                        {n}
                      </button>
                    ),
                  )}
                  {page < last && (
                    <button
                      aria-label="Следующая страница"
                      onClick={() => go(page + 1)}
                    >
                      ›
                    </button>
                  )}
                </nav>
              )}
            </div>
            <Filters
              goods={goods}
              apply={(value) => {
                setFilter(value);
                setPage(1);
              }}
            />
          </div>
        </>
      )}
      {detail && (
        <ProductModal product={detail} close={() => setDetail(null)} />
      )}
    </main>
  );
}
