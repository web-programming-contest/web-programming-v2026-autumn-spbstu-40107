import {useEffect, useRef, useState} from 'react';
import {api} from './api.js';
import {useCart, MAX_QUANTITY} from './cart.jsx';

const rubles = new Intl.NumberFormat('ru-RU');
export const money = (n) => `${rubles.format(n)} ₽`;
const forms = {one: 'товар', few: 'товара', many: 'товаров', other: 'товара'};
export const units = (n) =>
  `${n} ${forms[new Intl.PluralRules('ru').select(n)]}`;

export function useResource(path) {
  const [attempt, retry] = useState(0);
  const [state, set] = useState({loading: true});
  useEffect(() => {
    const controller = new AbortController();
    set({loading: true});
    api(path, {signal: controller.signal})
      .then((data) => set({data}))
      .catch((error) => {
        if (!controller.signal.aborted) {
          set({error: error.message});
        }
      });
    return () => controller.abort();
  }, [path, attempt]);
  return {...state, retry: () => retry((x) => x + 1)};
}

export function Status({resource}) {
  return resource.error ? (
    <div role="alert" className="notice">
      <p>{resource.error}</p>
      <button className="text-button" onClick={resource.retry}>
        Повторить
      </button>
    </div>
  ) : (
    <p role="status" className="notice">
      Загрузка…
    </p>
  );
}

export function Modal({title, children, close, wide = false}) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      el.close();
      document.body.style.overflow = old;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={wide ? 'wide' : ''}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = ref.current.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          ) {
            close();
          }
        }
      }}
    >
      <button
        className="close"
        type="button"
        aria-label="Закрыть"
        onClick={close}
      >
        ×
      </button>
      {children}
    </dialog>
  );
}

export function Field({label, error, required, ...input}) {
  return (
    <label className="field">
      <span>
        {label}
        {required && <b aria-hidden="true"> *</b>}
      </span>
      <input {...input} required={required} aria-invalid={Boolean(error)} />
      {error && <small role="alert">{error}</small>}
    </label>
  );
}

export function Stepper({quantity, change, name}) {
  return (
    <div className="stepper" role="group" aria-label={`Количество: ${name}`}>
      <button
        type="button"
        aria-label={`Уменьшить количество: ${name}`}
        onClick={() => change(quantity - 1)}
      >
        −
      </button>
      <span aria-live="polite">{quantity}</span>
      <button
        type="button"
        disabled={quantity >= MAX_QUANTITY}
        aria-label={`Увеличить количество: ${name}`}
        onClick={() => change(quantity + 1)}
      >
        +
      </button>
    </div>
  );
}

export function Buy({product}) {
  const {items, add, setQuantity} = useCart();
  const quantity = items.find((i) => i.id === product.id)?.quantity || 0;
  if (!quantity) {
    return (
      <button className="primary buy" onClick={() => add(product)}>
        <i className="cart-icon" />В корзину
      </button>
    );
  }
  return (
    <div className="buy-row">
      <a
        href="#/cart"
        className="in-cart"
        aria-label={`В корзине ${quantity} шт. Перейти в корзину`}
      >
        <i className="cart-icon" />
        {quantity} шт.
      </a>
      <Stepper
        name={product.name}
        quantity={quantity}
        change={(n) => setQuantity(product.id, n)}
      />
    </div>
  );
}

export function Tags({product, mode}) {
  return (
    <span className="tags">
      {product.is_new && mode !== 'hit' && (
        <span className="tag new">Новинка</span>
      )}
      {product.is_hit && mode !== 'new' && <span className="tag hit">Хит</span>}
    </span>
  );
}
export function Rating({product}) {
  return (
    <span className="rating" aria-label={`Рейтинг ${product.rating} из 5`}>
      <b aria-hidden="true">★</b>
      {String(product.rating).replace('.', ',')}
    </span>
  );
}
export function ProductCard({product, open, mode}) {
  return (
    <article className="product-card">
      <button
        className="card-button"
        onClick={() => open(product)}
        aria-label={`Открыть: ${product.name}`}
      >
        <span className="product-photo">
          <img src={product.image_url} alt="" />
          <Tags product={product} mode={mode} />
        </span>
        <strong className="price">{money(product.price)}</strong>
        <span className="product-name">{product.name}</span>
        <Rating product={product} />
      </button>
      {!mode && <Buy product={product} />}
    </article>
  );
}

export function ProductModal({product, close}) {
  return (
    <Modal title={product.name} close={close} wide>
      <div className="product-details">
        <div className="product-photo">
          <img src={product.image_url} alt={product.name} />
          <Tags product={product} />
        </div>
        <section>
          <h2>{product.name}</h2>
          <Rating product={product} />
          <p>{product.description}</p>
          <h3>Характеристики</h3>
          <dl>
            {Object.entries(product.specs).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="detail-buy">
            <strong className="price">{money(product.price)}</strong>
            <Buy product={product} />
          </div>
        </section>
      </div>
    </Modal>
  );
}
