export default function QuantityControl({
  value,
  onChange,
  compact = false,
  label = 'товара',
}) {
  return (
    <div
      className={`quantity-control${compact ? ' quantity-compact' : ''}`}
      onClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        aria-label={`Уменьшить количество ${label}`}
      >
        −
      </button>
      <span className="quantity-value" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        aria-label={`Увеличить количество ${label}`}
      >
        +
      </button>
    </div>
  );
}
