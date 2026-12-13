import React, {useState} from 'react';
import ProductCard from './ProductCard';

export default function Carousel({products, onOpenModal}) {
  const [startIndex, setStartIndex] = useState(0);
  const visibleCount = 3;

  if (!products.length) {
    return null;
  }

  const handlePrev = () => {
    setStartIndex((prev) => (prev - 1 + products.length) % products.length);
  };

  const handleNext = () => {
    setStartIndex((prev) => (prev + 1) % products.length);
  };

  const visibleItems = [];
  const count = Math.min(visibleCount, products.length);
  for (let i = 0; i < count; i++) {
    visibleItems.push(products[(startIndex + i) % products.length]);
  }

  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
      <button
        type="button"
        className="stepper-btn"
        style={{width: 40, height: 40, flexShrink: 0}}
        onClick={handlePrev}
        aria-label="Назад"
      >
        ‹
      </button>

      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 18,
        }}
      >
        {visibleItems.map((item) => (
          <ProductCard
            key={`${item.id}-${startIndex}`}
            product={item}
            onOpenModal={onOpenModal}
            showCartButton={false}
          />
        ))}
      </div>

      <button
        type="button"
        className="stepper-btn"
        style={{width: 40, height: 40, flexShrink: 0}}
        onClick={handleNext}
        aria-label="Вперед"
      >
        ›
      </button>
    </div>
  );
}
