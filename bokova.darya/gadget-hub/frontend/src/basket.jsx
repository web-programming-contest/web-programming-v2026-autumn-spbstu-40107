import {useState, useRef} from 'react';
import {useCart} from './cart.jsx';
import {api} from './api.js';
import {
  Field,
  Modal,
  Status,
  Stepper,
  money,
  units,
  useResource,
} from './shared.jsx';

function History() {
  const resource = useResource('/orders');
  if (!resource.data) {
    return <Status resource={resource} />;
  }
  if (!resource.data.length) {
    return (
      <div className="empty">
        <h2>Заказов пока нет</h2>
        <p>Здесь появятся ваши оформленные покупки.</p>
        <a className="primary" href="#/catalog">
          Перейти в каталог
        </a>
      </div>
    );
  }
  return (
    <div className="history panel">
      <table>
        <thead>
          <tr>
            <th>Заказ</th>
            <th>Количество</th>
            <th>Стоимость</th>
          </tr>
        </thead>
        <tbody>
          {resource.data.map((o) => (
            <tr key={o.id}>
              <td>
                № {o.id} от {new Date(o.date).toLocaleDateString('ru-RU')}
              </td>
              <td>{units(o.quantity)}</td>
              <td>{money(o.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Checkout({items, complete, busy, setBusy}) {
  const [values, set] = useState({
    phone: '',
    email: '',
    delivery: 'pickup',
    address: '',
    payment: 'card',
    packaging: false,
  });
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const attempt = useRef({});
  function change(key, value) {
    set((v) => ({...v, [key]: value}));
    setErrors((e) => ({...e, [key]: ''}));
  }
  async function submit(e) {
    e.preventDefault();
    if (busy) {
      return;
    }
    const invalid = {};
    if (!values.phone.trim()) {
      invalid.phone = 'Заполните обязательное поле';
    } else if (
      !/^[+\d\s()-]+$/.test(values.phone.trim()) ||
      !/^\d{7,15}$/.test(values.phone.replace(/\D/g, ''))
    ) {
      invalid.phone = 'Введите номер телефона';
    }
    if (
      values.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())
    ) {
      invalid.email = 'Введите e-mail в формате name@example.ru';
    }
    if (values.delivery === 'delivery' && !values.address.trim()) {
      invalid.address = 'Заполните обязательное поле';
    }
    setErrors(invalid);
    setFailure('');
    if (Object.keys(invalid).length) {
      e.currentTarget.elements[Object.keys(invalid)[0]]?.focus();
      return;
    }
    const body = {
      ...values,
      address: values.delivery === 'delivery' ? values.address : '',
      items: items.map(({id, quantity}) => ({id, quantity})),
    };
    const signature = JSON.stringify(body);
    if (attempt.current.signature !== signature) {
      attempt.current = {signature, id: crypto.randomUUID()};
    }
    setBusy(true);
    try {
      complete(
        await api('/orders', {
          method: 'POST',
          body: {...body, requestId: attempt.current.id},
        }),
      );
    } catch (error) {
      setFailure(error.message);
    } finally {
      setBusy(false);
    }
  }
  function field(key, label, type, required, max) {
    return (
      <Field
        label={label}
        name={key}
        type={type}
        required={required}
        maxLength={max}
        error={errors[key]}
        value={values[key]}
        onChange={(e) => change(key, e.target.value)}
      />
    );
  }
  return (
    <section className="checkout">
      <h2>Оформление заказа</h2>
      <form className="panel" onSubmit={submit} noValidate>
        <fieldset disabled={busy}>
          <div className="form-pair">
            {field('phone', 'Телефон', 'tel', true, 40)}
            {field('email', 'E-mail', 'email', false, 254)}
          </div>
          <div className="radio-pair">
            {[
              ['pickup', 'Самовывоз'],
              ['delivery', 'Доставка'],
            ].map(([value, label]) => (
              <label key={value} className="check">
                <input
                  type="radio"
                  name="delivery"
                  checked={values.delivery === value}
                  onChange={() => change('delivery', value)}
                />
                {label}
              </label>
            ))}
          </div>
          {values.delivery === 'delivery' &&
            field('address', 'Адрес доставки', 'text', true, 500)}
          <label className="field pay">
            <span>Способ оплаты</span>
            <select
              name="payment"
              value={values.payment}
              onChange={(e) => change('payment', e.target.value)}
            >
              <option value="card">По карте</option>
              <option value="cash">Наличными</option>
            </select>
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={values.packaging}
              onChange={(e) => change('packaging', e.target.checked)}
            />
            Нужна упаковка
          </label>
          {failure && (
            <p className="error" role="alert">
              {failure}
            </p>
          )}
          <button className="primary" disabled={busy}>
            {busy ? 'Оформляем…' : 'Оформить заказ'}
          </button>
        </fieldset>
      </form>
    </section>
  );
}
export function Basket() {
  const {items, count, subtotal, setQuantity, remove, clear} = useCart();
  const [history, setHistory] = useState(false);
  const [selected, setSelected] = useState([]);
  const [deleting, setDeleting] = useState([]);
  const [order, setOrder] = useState(null);
  const [busy, setBusy] = useState(false);
  function confirm() {
    deleting.forEach(remove);
    setSelected((ids) => ids.filter((id) => !deleting.includes(id)));
    setDeleting([]);
  }
  return (
    <main className="basket-page">
      <div className="wrap">
        <h1 className="sr-only">Корзина и история заказов</h1>
        <nav className="tabs" aria-label="Разделы корзины">
          {['Корзина', 'История заказов'].map((name, i) => (
            <button
              disabled={busy}
              key={name}
              aria-current={history === Boolean(i) ? 'page' : undefined}
              onClick={() => setHistory(Boolean(i))}
            >
              {name}
            </button>
          ))}
        </nav>
        {history ? (
          <History />
        ) : !items.length ? (
          <section className="empty">
            <img src="/assets/empty-cart.png" alt="" />
            <h2>Пока пусто</h2>
            <p>
              Ознакомьтесь с новинками и хитами на главной или найдите нужное в
              каталоге
            </p>
            <div className="actions">
              <a className="primary" href="#/catalog">
                Перейти в каталог
              </a>
              <a href="#/">Главная страница</a>
            </div>
          </section>
        ) : (
          <>
            <fieldset className="panel cart-panel" disabled={busy}>
              <div className="bulk">
                <label className="check">
                  <input
                    type="checkbox"
                    checked={selected.length === items.length}
                    onChange={(e) =>
                      setSelected(
                        e.target.checked ? items.map((i) => i.id) : [],
                      )
                    }
                  />
                  Выбрать все
                </label>
                {selected.length > 0 && (
                  <button
                    className="pink-link"
                    onClick={() => setDeleting(selected)}
                  >
                    Удалить выбранные
                  </button>
                )}
              </div>
              {items.map((item) => (
                <article className="cart-line" key={item.id}>
                  <input
                    aria-label={`Выбрать: ${item.name}`}
                    type="checkbox"
                    checked={selected.includes(item.id)}
                    onChange={(e) =>
                      setSelected(
                        e.target.checked
                          ? [...selected, item.id]
                          : selected.filter((id) => id !== item.id),
                      )
                    }
                  />
                  <img src={item.image_url} alt="" />
                  <span className="line-name">{item.name}</span>
                  <Stepper
                    name={item.name}
                    quantity={item.quantity}
                    change={(n) =>
                      n ? setQuantity(item.id, n) : setDeleting([item.id])
                    }
                  />
                  <strong>{money(item.price * item.quantity)}</strong>
                  <button
                    className="pink-link"
                    onClick={() => setDeleting([item.id])}
                  >
                    Удалить
                  </button>
                </article>
              ))}
              <p className="cart-total">
                {units(count)} на {money(subtotal)}
              </p>
            </fieldset>
            <Checkout
              items={items}
              busy={busy}
              setBusy={setBusy}
              complete={(o) => {
                clear();
                setSelected([]);
                setOrder(o);
              }}
            />
          </>
        )}
        {deleting.length > 0 && (
          <Modal title="Удаление из корзины" close={() => setDeleting([])}>
            <h2>Вы уверены, что хотите удалить?</h2>
            <p>
              {deleting.length === 1
                ? items.find((i) => i.id === deleting[0])?.name
                : `Выбранные позиции: ${deleting.length}`}
            </p>
            <div className="actions end">
              <button className="pink-link" onClick={() => setDeleting([])}>
                Отмена
              </button>
              <button className="primary" onClick={confirm}>
                Да, удалить
              </button>
            </div>
          </Modal>
        )}
        {order && (
          <Modal title="Спасибо за заказ!" close={() => setOrder(null)}>
            <div className="success-icon" aria-hidden="true">
              ✓
            </div>
            <h2>Спасибо за заказ!</h2>
            <p>Спасибо, ваш заказ успешно оформлен.</p>
            <p>
              Заказ № {order.id} на {money(order.total)}.
            </p>
            <div className="actions end">
              <button
                className="text-button"
                onClick={() => {
                  setOrder(null);
                  setHistory(true);
                }}
              >
                История заказов
              </button>
              <button className="primary" onClick={() => setOrder(null)}>
                Ок
              </button>
            </div>
          </Modal>
        )}
      </div>
    </main>
  );
}
