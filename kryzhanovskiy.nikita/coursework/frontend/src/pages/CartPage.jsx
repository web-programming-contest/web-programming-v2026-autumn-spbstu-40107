import {useEffect, useMemo, useRef, useState} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {api, ApiError} from '../api.js';
import {useCart} from '../CartContext.jsx';
import Modal from '../components/Modal.jsx';
import QuantityControl from '../components/QuantityControl.jsx';
import {ChevronIcon} from '../components/Icons.jsx';
import {
  formatDate,
  formatPrice,
  itemsLabel,
  phoneDigits,
} from '../lib/format.js';
import {usePageTitle} from '../lib/usePageTitle.js';

function CabinetTabs({active}) {
  return (
    <nav className="cabinet-tabs" aria-label="Разделы корзины">
      <Link
        className={`cabinet-tab${active === 'cart' ? ' is-active' : ''}`}
        to="/cart"
      >
        Корзина
      </Link>
      <Link
        className={`cabinet-tab${active === 'orders' ? ' is-active' : ''}`}
        to="/orders"
      >
        История заказов
      </Link>
    </nav>
  );
}

function EmptyCart() {
  return (
    <div className="empty-cart">
      <img
        className="empty-cart-image"
        src="/assets/empty-cart.webp"
        alt=""
        width="184"
        height="150"
      />
      <h2>Пока пусто</h2>
      <p>
        Ознакомьтесь с новинками и хитами на главной
        <br />
        или найдите нужное в каталоге
      </p>
      <div className="empty-cart-actions">
        <Link className="button button-primary" to="/catalog">
          Перейти в каталог
        </Link>
        <Link className="text-link" to="/">
          Главная страница
        </Link>
      </div>
    </div>
  );
}

function CartTab() {
  const {items, cart, setQuantity, removeMany, clear} = useCart();
  const [selected, setSelected] = useState({});
  const [pendingDelete, setPendingDelete] = useState(null);
  const selectAllRef = useRef(null);
  const [form, setForm] = useState({
    phone: '',
    email: '',
    method: 'pickup',
    address: '',
    payment: '',
    packaging: true,
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [successOrder, setSuccessOrder] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    setSelected((previous) => {
      const next = {};
      for (const entry of items) {
        next[entry.product.id] = previous[entry.product.id] ?? true;
      }
      return next;
    });
  }, [cart]);

  const selectedItems = useMemo(
    () => items.filter((entry) => selected[entry.product.id]),
    [items, selected],
  );
  const selectedCount = selectedItems.length;
  const allSelected = items.length > 0 && selectedCount === items.length;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate =
        selectedCount > 0 && selectedCount < items.length;
    }
  }, [selectedCount, items.length]);

  const selectedQuantity = selectedItems.reduce(
    (sum, entry) => sum + entry.quantity,
    0,
  );
  const selectedTotal = selectedItems.reduce(
    (sum, entry) => sum + entry.product.price * entry.quantity,
    0,
  );

  function toggleAll() {
    const next = {};
    for (const entry of items) {
      next[entry.product.id] = !allSelected;
    }
    setSelected(next);
  }

  function toggleOne(id) {
    setSelected((previous) => ({...previous, [id]: !previous[id]}));
  }

  function requestDelete(ids) {
    if (!ids.length) {
      return;
    }
    const names = ids
      .map((id) => items.find((entry) => entry.product.id === id)?.product.name)
      .filter(Boolean);
    setPendingDelete({ids, names});
  }

  function confirmDelete() {
    if (!pendingDelete) {
      return;
    }
    removeMany(pendingDelete.ids);
    setSelected((previous) => {
      const next = {...previous};
      for (const id of pendingDelete.ids) {
        delete next[id];
      }
      return next;
    });
    setPendingDelete(null);
  }

  function handleChange(event) {
    const {name, value, type, checked} = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }));
    setErrors((previous) => ({...previous, [name]: undefined}));
    setRequestError('');
  }

  function validate() {
    const nextErrors = {};
    const digits = phoneDigits(form.phone);
    if (digits.length < 10 || digits.length > 15) {
      nextErrors.phone = 'Введите корректный номер телефона';
    }
    if (
      form.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      nextErrors.email = 'Введите корректный e-mail';
    }
    if (form.method === 'delivery' && form.address.trim().length < 5) {
      nextErrors.address = 'Введите адрес доставки';
    }
    return nextErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!selectedItems.length) {
      setRequestError('Выберите хотя бы один товар');
      return;
    }
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      return;
    }

    setSubmitting(true);
    setRequestError('');
    try {
      const data = await api.order({
        customer: {phone: form.phone.trim(), email: form.email.trim()},
        delivery: {
          method: form.method,
          address: form.method === 'delivery' ? form.address.trim() : '',
        },
        payment: form.payment || null,
        packaging: form.packaging,
        items: selectedItems.map((entry) => ({
          id: entry.product.id,
          quantity: entry.quantity,
        })),
      });
      setSuccessOrder(data.order);
    } catch (error) {
      if (error instanceof ApiError && error.fields) {
        setErrors(error.fields);
      }
      setRequestError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  function finishSuccess() {
    if (!successOrder) {
      return;
    }
    clear();
    setSuccessOrder(null);
    navigate('/orders');
  }

  if (!items.length) {
    return <EmptyCart />;
  }

  return (
    <>
      <div className="cart-card">
        <div className="cart-head">
          <label className="check-row select-all-row">
            <input
              ref={selectAllRef}
              type="checkbox"
              checked={allSelected}
              onChange={toggleAll}
            />
            <span>Выбрать все</span>
          </label>
          {selectedCount > 0 ? (
            <button
              className="text-link text-link-danger"
              type="button"
              onClick={() =>
                requestDelete(selectedItems.map((entry) => entry.product.id))
              }
            >
              {allSelected
                ? 'Удалить все'
                : `Удалить выбранные (${selectedCount})`}
            </button>
          ) : null}
        </div>

        <div className="cart-lines">
          {items.map((entry) => {
            const {product, quantity} = entry;
            return (
              <div className="cart-line" key={product.id}>
                <label className="cart-line-check">
                  <input
                    type="checkbox"
                    checked={Boolean(selected[product.id])}
                    onChange={() => toggleOne(product.id)}
                    aria-label={`Выбрать ${product.name}`}
                  />
                </label>
                <div className="cart-line-image">
                  <img src={product.image} alt="" loading="lazy" />
                </div>
                <div className="cart-line-name">{product.name}</div>
                <QuantityControl
                  value={quantity}
                  onChange={(next) => setQuantity(product.id, next)}
                  label={product.name}
                  compact
                />
                <div className="cart-line-price">
                  {formatPrice(product.price * quantity)}
                </div>
                <button
                  className="cart-line-remove"
                  type="button"
                  onClick={() => requestDelete([product.id])}
                >
                  <span aria-hidden="true">×</span>
                  Удалить
                </button>
              </div>
            );
          })}
        </div>

        <div className="cart-summary">
          {selectedQuantity
            ? `${itemsLabel(selectedQuantity)} на ${formatPrice(selectedTotal)}`
            : 'Выберите товары для оформления'}
        </div>
      </div>

      <section className="checkout-section">
        <h2 className="section-title">Оформление заказа</h2>
        <form className="checkout-card" onSubmit={handleSubmit} noValidate>
          <div className="checkout-row">
            <div className={`field${errors.phone ? ' has-error' : ''}`}>
              <label htmlFor="checkout-phone">
                Телефон <span className="required">*</span>
              </label>
              <input
                id="checkout-phone"
                name="phone"
                type="tel"
                placeholder="+7 (___) ___-__-__"
                value={form.phone}
                onChange={handleChange}
                autoComplete="tel"
                aria-invalid={Boolean(errors.phone)}
              />
              {errors.phone ? (
                <span className="field-error">{errors.phone}</span>
              ) : null}
            </div>
            <div className={`field${errors.email ? ' has-error' : ''}`}>
              <label htmlFor="checkout-email">E-mail</label>
              <input
                id="checkout-email"
                name="email"
                type="email"
                placeholder="you@example.ru"
                value={form.email}
                onChange={handleChange}
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email ? (
                <span className="field-error">{errors.email}</span>
              ) : null}
            </div>
          </div>

          <div className="checkout-row delivery-row">
            <label className="radio-row">
              <input
                type="radio"
                name="method"
                value="pickup"
                checked={form.method === 'pickup'}
                onChange={handleChange}
              />
              <span>Самовывоз</span>
            </label>
            <label className="radio-row">
              <input
                type="radio"
                name="method"
                value="delivery"
                checked={form.method === 'delivery'}
                onChange={handleChange}
              />
              <span>Доставка</span>
            </label>
          </div>

          {form.method === 'delivery' ? (
            <div
              className={`field field-wide${errors.address ? ' has-error' : ''}`}
            >
              <label htmlFor="checkout-address">
                Адрес доставки <span className="required">*</span>
              </label>
              <input
                id="checkout-address"
                name="address"
                type="text"
                placeholder="Город, улица, дом, квартира"
                value={form.address}
                onChange={handleChange}
                autoComplete="street-address"
                aria-invalid={Boolean(errors.address)}
              />
              {errors.address ? (
                <span className="field-error">{errors.address}</span>
              ) : null}
            </div>
          ) : null}

          <div className="field field-payment">
            <label htmlFor="checkout-payment">Способ оплаты</label>
            <div className="select-wrap">
              <select
                id="checkout-payment"
                name="payment"
                value={form.payment}
                onChange={handleChange}
              >
                <option value="">Не выбрано</option>
                <option value="card">По карте</option>
                <option value="cash">Наличными</option>
              </select>
            </div>
          </div>

          <label className="check-row packaging-row">
            <input
              type="checkbox"
              name="packaging"
              checked={form.packaging}
              onChange={handleChange}
            />
            <span>Нужна упаковка</span>
          </label>

          {requestError ? (
            <p className="checkout-error" role="alert">
              {requestError}
            </p>
          ) : null}

          <button
            className="button button-primary checkout-submit"
            type="submit"
            disabled={submitting || !selectedCount}
          >
            {submitting ? 'Оформляем…' : 'Оформить заказ'}
          </button>
        </form>
      </section>

      {pendingDelete ? (
        <Modal
          onClose={() => setPendingDelete(null)}
          className="confirm-modal"
          labelledBy="delete-modal-title"
        >
          <h2 id="delete-modal-title" className="confirm-title">
            {pendingDelete.names.length === 1
              ? `Вы действительно хотите удалить «${pendingDelete.names[0]}»?`
              : `Вы действительно хотите удалить выбранные товары (${pendingDelete.names.length})?`}
          </h2>
          <div className="modal-actions modal-actions-split">
            <button
              className="text-link text-link-danger"
              type="button"
              onClick={() => setPendingDelete(null)}
            >
              Отмена
            </button>
            <button
              className="button button-primary"
              type="button"
              onClick={confirmDelete}
            >
              Да, удалить
            </button>
          </div>
        </Modal>
      ) : null}

      {successOrder ? (
        <Modal
          onClose={finishSuccess}
          className="success-modal"
          labelledBy="success-modal-title"
        >
          <img
            className="success-image"
            src="/assets/success.webp"
            alt=""
            width="72"
            height="70"
          />
          <h2 id="success-modal-title">Спасибо за заказ!</h2>
          <p className="success-number">Номер заказа {successOrder.number}.</p>
          <p className="success-text">
            Спасибо, ваш заказ успешно оформлен. Мы свяжемся с вами в течение 10
            минут, чтобы уточнить удобное для вас время доставки
          </p>
          <div className="modal-actions modal-actions-end">
            <button
              className="button button-primary"
              type="button"
              onClick={finishSuccess}
            >
              Ок
            </button>
          </div>
        </Modal>
      ) : null}
    </>
  );
}

function OrdersTab() {
  const [orders, setOrders] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(() => new Set());
  const navigate = useNavigate();

  function toggleOrder(number) {
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(number)) {
        next.delete(number);
      } else {
        next.add(number);
      }
      return next;
    });
  }

  useEffect(() => {
    let active = true;
    api
      .orders()
      .then((data) => {
        if (active) {
          setOrders(data.orders);
        }
      })
      .catch((requestError) => {
        if (!active) {
          return;
        }
        if (requestError.status === 401) {
          navigate('/login', {replace: true, state: {from: '/orders'}});
          return;
        }
        setError(requestError.message);
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [navigate]);

  if (loading) {
    return (
      <div className="cabinet-loader">
        <span className="spinner" aria-hidden="true" />
        <span>Загружаем историю заказов…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-error" role="alert">
        {error}
      </div>
    );
  }

  if (!orders?.length) {
    return (
      <div className="orders-empty">
        <h2>Заказов пока нет</h2>
        <p>Оформите первый заказ — и он появится здесь.</p>
        <Link className="button button-primary" to="/catalog">
          Перейти в каталог
        </Link>
      </div>
    );
  }

  return (
    <div className="orders-card">
      {orders.map((order) => {
        const quantity = order.items.reduce(
          (sum, item) => sum + item.quantity,
          0,
        );
        const isOpen = expanded.has(order.number);
        return (
          <div
            className={`order-item${isOpen ? ' is-open' : ''}`}
            key={order.number}
          >
            <button
              className="order-row"
              type="button"
              onClick={() => toggleOrder(order.number)}
              aria-expanded={isOpen}
              aria-controls={`order-details-${order.number}`}
            >
              <span className="order-row-number">
                № {order.number} от {formatDate(order.createdAt)}
              </span>
              <span className="order-row-count">{itemsLabel(quantity)}</span>
              <span className="order-row-total">
                {formatPrice(order.total)}
              </span>
              <span className="order-row-chevron" aria-hidden="true">
                <ChevronIcon size={16} />
              </span>
            </button>

            {isOpen ? (
              <div
                className="order-details"
                id={`order-details-${order.number}`}
              >
                <div className="order-detail-head" aria-hidden="true">
                  <span>Состав заказа</span>
                  <span>Количество</span>
                  <span>Стоимость</span>
                </div>
                {order.items.map((item) => (
                  <div className="order-detail-line" key={item.id}>
                    <div className="order-detail-name">
                      <img src={item.image} alt="" loading="lazy" />
                      <span>{item.name}</span>
                    </div>
                    <span className="order-detail-qty">
                      {item.quantity} шт.
                    </span>
                    <span className="order-detail-price">
                      {formatPrice(
                        item.lineTotal ?? item.price * item.quantity,
                      )}
                    </span>
                  </div>
                ))}
                <div className="order-details-total">
                  <span>Итого по заказу</span>
                  <span>{formatPrice(order.total)}</span>
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export default function CartPage({tab = 'cart'}) {
  usePageTitle(tab === 'orders' ? 'История заказов' : 'Корзина');

  return (
    <div className="cabinet-page">
      <div className="container">
        <CabinetTabs active={tab} />
        {tab === 'orders' ? <OrdersTab /> : <CartTab />}
      </div>
    </div>
  );
}
