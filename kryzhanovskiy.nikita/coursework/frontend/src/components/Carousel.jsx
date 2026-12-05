import {useEffect, useMemo, useState} from 'react';
import {ChevronIcon} from './Icons.jsx';

export default function Carousel({
  title,
  description,
  icon,
  items,
  renderItem,
}) {
  const [page, setPage] = useState(0);
  const pageSize = 3;
  const pages = Math.max(1, Math.ceil(items.length / pageSize));

  useEffect(() => {
    setPage((current) => (current >= pages ? 0 : current));
  }, [pages]);

  const visible = useMemo(() => {
    if (!items.length) {
      return [];
    }
    const start = (page * pageSize) % items.length;
    return Array.from(
      {length: Math.min(pageSize, items.length)},
      (_, index) => items[(start + index) % items.length],
    );
  }, [items, page]);

  function previous() {
    setPage((current) => (current - 1 + pages) % pages);
  }

  function next() {
    setPage((current) => (current + 1) % pages);
  }

  return (
    <div className="carousel-layout">
      <div className="carousel-intro">
        <span className="carousel-icon">{icon}</span>
        <h2 className="section-title">{title}</h2>
        <p className="section-description">{description}</p>
      </div>

      <div className="carousel-viewport">
        {pages > 1 ? (
          <button
            className="carousel-arrow carousel-arrow-left"
            type="button"
            onClick={previous}
            aria-label="Предыдущие товары"
          >
            <ChevronIcon direction="left" />
          </button>
        ) : null}

        <div className="carousel-track">
          {visible.map((item, index) => (
            <div className="carousel-item" key={`${item.id}-${index}`}>
              {renderItem(item)}
            </div>
          ))}
        </div>

        {pages > 1 ? (
          <button
            className="carousel-arrow carousel-arrow-right"
            type="button"
            onClick={next}
            aria-label="Следующие товары"
          >
            <ChevronIcon />
          </button>
        ) : null}
      </div>
    </div>
  );
}
