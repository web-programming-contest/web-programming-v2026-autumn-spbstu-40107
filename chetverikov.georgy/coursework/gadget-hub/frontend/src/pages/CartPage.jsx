import React, {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import {api} from '../api/client';
import {useCart} from '../context/CartContext';
import ConfirmModal from '../components/ConfirmModal';

const FALLBACK_SVG =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='90' height='90' viewBox='0 0 90 90'><rect width='90' height='90' rx='10' fill='%23e6e9f0'/></svg>";

export default function CartPage() {
  const {items, updateQuantity, removeItems, clearCart} = useCart();

  // Вкладки: 'cart' | 'orders'
  const [activeTab, setActiveTab] = useState('cart');
  const [orders, setOrders] = useState([]);

  // Выбранные чекбоксами товары (по умолчанию выбраны все в корзине)
  const [selectedIds, setSelectedIds] = useState([]);

  // Pop-up подтверждения удаления
  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    ids: [],
    text: '',
  });

  // Pop-up успешного заказа
  const [orderSuccessInfo, setOrderSuccessInfo] = useState(null);

  // Поля формы оформления заказа
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [deliveryType, setDeliveryType] = useState('pickup'); // 'pickup' | 'delivery'
  const [address, setAddress] = useState('');
  const [payment, setPayment] = useState('По карте');
  const [needPackage, setNeedPackage] = useState(false);

  const [formErrors, setFormErrors] = useState({
    phone: false,
    address: false,
    items: false,
  });

  useEffect(() => {
    setSelectedIds(items.map((i) => i.id));
  }, [items]);

  const loadOrders = () => {
    api
      .getOrders()
      .then(setOrders)
      .catch(() => setOrders([]));
  };

  useEffect(() => {
    if (activeTab === 'orders') {
      loadOrders();
    }
  }, [activeTab]);

  const allSelected = items.length > 0 && selectedIds.length === items.length;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map((i) => i.id));
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const askDeleteSingle = (item) => {
    setDeleteDialog({
      open: true,
      ids: [item.id],
      text: `Вы уверены, что хотите удалить «${item.name}»?`,
    });
  };

  const askDeleteSelected = () => {
    if (selectedIds.length === 0) {
      return;
    }
    setDeleteDialog({
      open: true,
      ids: selectedIds,
      text: 'Вы уверены, что хотите удалить выбранные товары?',
    });
  };

  const confirmDelete = () => {
    removeItems(deleteDialog.ids);
    setDeleteDialog({open: false, ids: [], text: ''});
  };

  const selectedItems = items.filter((i) => selectedIds.includes(i.id));
  const selectedUnitsCount = selectedItems.reduce(
    (sum, i) => sum + i.quantity,
    0,
  );
  const selectedTotalPrice = selectedItems.reduce(
    (sum, i) => sum + i.price * i.quantity,
    0,
  );

  const handleOrderSubmit = async (e) => {
    e.preventDefault();

    const phoneInvalid = !phone.trim();
    const addressInvalid = deliveryType === 'delivery' && !address.trim();
    const itemsInvalid = selectedItems.length === 0;

    setFormErrors({
      phone: phoneInvalid,
      address: addressInvalid,
      items: itemsInvalid,
    });

    if (phoneInvalid || addressInvalid || itemsInvalid) {
      return;
    }

    try {
      const created = await api.createOrder({
        email: email.trim(),
        phone: phone.trim(),
        deliveryType,
        address: deliveryType === 'delivery' ? address.trim() : 'Самовывоз',
        payment,
        needPackage,
        items: selectedItems.map((i) => ({
          productId: i.id,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
        })),
      });

      clearCart();
      setEmail('');
      setPhone('');
      setAddress('');
      setNeedPackage(false);
      setOrderSuccessInfo(created);
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="container" style={{paddingTop: 32}}>
      {/* Табы Корзина / История заказов */}
      <div
        style={{
          display: 'flex',
          gap: 32,
          borderBottom: '2px solid #eef1f6',
          marginBottom: 32,
        }}
      >
        {[
          {id: 'cart', label: 'Корзина'},
          {id: 'orders', label: 'История заказов'},
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                background: 'none',
                border: 'none',
                paddingBottom: 12,
                fontSize: 20,
                fontWeight: 600,
                cursor: 'pointer',
                color: active ? 'var(--color-blue)' : 'var(--color-text-muted)',
                borderBottom: active
                  ? '3px solid var(--color-blue)'
                  : '3px solid transparent',
                marginBottom: -2,
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ВКЛАДКА 1: КОРЗИНА */}
      {activeTab === 'cart' && (
        <>
          {items.length === 0 ? (
            <div style={{textAlign: 'center', padding: '72px 0'}}>
              <div
                style={{
                  width: 96,
                  height: 96,
                  margin: '0 auto 20px',
                  borderRadius: 20,
                  background: 'var(--color-blue-light)',
                  color: 'var(--color-blue)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 42,
                }}
              >
                🛒
              </div>
              <h2 className="h24" style={{marginBottom: 12}}>
                Пока пусто
              </h2>
              <p
                className="p14"
                style={{color: 'var(--color-text-muted)', marginBottom: 24}}
              >
                Ознакомьтесь с новинками и хитами на главной или найдите нужное
                в каталоге
              </p>
              <Link to="/catalog" className="btn btn-blue">
                Перейти в каталог
              </Link>
            </div>
          ) : (
            <div>
              {/* Панель Выбрать все / Удалить все */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 24,
                  marginBottom: 16,
                }}
              >
                <label className="check-label">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                  />
                  <span>Выбрать все</span>
                </label>

                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{
                      border: 'none',
                      background: 'none',
                      cursor: 'pointer',
                      fontSize: 14,
                    }}
                    onClick={askDeleteSelected}
                  >
                    × Удалить выбранные
                  </button>
                )}
              </div>

              {/* Список карточек товаров в корзине */}
              <div style={{borderTop: '1px solid #eef1f6'}}>
                {items.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '32px 96px 1fr 140px 140px 110px',
                      alignItems: 'center',
                      gap: 20,
                      padding: '20px 0',
                      borderBottom: '1px solid #eef1f6',
                    }}
                  >
                    <input
                      type="checkbox"
                      style={{
                        width: 17,
                        height: 17,
                        accentColor: 'var(--color-blue)',
                      }}
                      checked={selectedIds.includes(item.id)}
                      onChange={() => toggleSelectOne(item.id)}
                    />

                    <div
                      style={{
                        width: 96,
                        height: 96,
                        background: 'var(--color-surface)',
                        borderRadius: 'var(--radius-md)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: 8,
                      }}
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '100%',
                          objectFit: 'contain',
                        }}
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_SVG;
                        }}
                      />
                    </div>

                    <div className="p16" style={{fontWeight: 500}}>
                      {item.name}
                    </div>

                    <div className="qty-stepper">
                      <button
                        type="button"
                        className="stepper-btn"
                        onClick={() => updateQuantity(item.id, -1)}
                      >
                        −
                      </button>
                      <span className="stepper-val">{item.quantity}</span>
                      <button
                        type="button"
                        className="stepper-btn"
                        onClick={() => updateQuantity(item.id, 1)}
                      >
                        +
                      </button>
                    </div>

                    <div className="h20">
                      {(item.price * item.quantity).toLocaleString('ru-RU')} ₽
                    </div>

                    <button
                      type="button"
                      className="btn-ghost"
                      style={{
                        border: 'none',
                        background: 'none',
                        cursor: 'pointer',
                        fontSize: 14,
                        textAlign: 'right',
                      }}
                      onClick={() => askDeleteSingle(item)}
                    >
                      × Удалить
                    </button>
                  </div>
                ))}
              </div>

              {/* Итоговая строка */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  padding: '20px 0 36px',
                  fontSize: 20,
                  fontWeight: 700,
                }}
              >
                {selectedUnitsCount} товара на{' '}
                {selectedTotalPrice.toLocaleString('ru-RU')} ₽
              </div>

              {/* Секция «Оформление заказа» */}
              <section
                style={{
                  maxWidth: 680,
                  background: '#ffffff',
                  border: '1px solid #eef1f6',
                  borderRadius: 'var(--radius-lg)',
                  padding: 28,
                }}
              >
                <h2 className="h24" style={{marginBottom: 20}}>
                  Оформление заказа
                </h2>

                <form
                  onSubmit={handleOrderSubmit}
                  noValidate
                  style={{display: 'flex', flexDirection: 'column', gap: 18}}
                >
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: 16,
                    }}
                  >
                    <div className="field-group">
                      <label className="field-label">
                        Телефон<span className="req-star">*</span>
                      </label>
                      <input
                        type="tel"
                        className={`input-control ${formErrors.phone ? 'input-error' : ''}`}
                        placeholder="+7 (999) 000-00-00"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (formErrors.phone) {
                            setFormErrors((p) => ({...p, phone: false}));
                          }
                        }}
                      />
                      {formErrors.phone && (
                        <span className="error-text">
                          Заполните обязательное поле
                        </span>
                      )}
                    </div>

                    <div className="field-group">
                      <label className="field-label">E-mail</label>
                      <input
                        type="email"
                        className="input-control"
                        placeholder="example@mail.ru"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Радиокнопки Самовывоз / Доставка */}
                  <div style={{display: 'flex', gap: 24}}>
                    <label className="check-label">
                      <input
                        type="radio"
                        name="deliveryType"
                        checked={deliveryType === 'pickup'}
                        onChange={() => setDeliveryType('pickup')}
                      />
                      <span>Самовывоз</span>
                    </label>

                    <label className="check-label">
                      <input
                        type="radio"
                        name="deliveryType"
                        checked={deliveryType === 'delivery'}
                        onChange={() => setDeliveryType('delivery')}
                      />
                      <span>Доставка</span>
                    </label>
                  </div>

                  {/* Поле Адрес — отображается только при выборе доставки */}
                  {deliveryType === 'delivery' && (
                    <div className="field-group">
                      <label className="field-label">
                        Адрес доставки<span className="req-star">*</span>
                      </label>
                      <input
                        type="text"
                        className={`input-control ${formErrors.address ? 'input-error' : ''}`}
                        placeholder="Город, улица, дом, квартира"
                        value={address}
                        onChange={(e) => {
                          setAddress(e.target.value);
                          if (formErrors.address) {
                            setFormErrors((p) => ({...p, address: false}));
                          }
                        }}
                      />
                      {formErrors.address && (
                        <span className="error-text">
                          Заполните обязательное поле
                        </span>
                      )}
                    </div>
                  )}

                  {/* Дропдаун Способ оплаты */}
                  <div className="field-group" style={{maxWidth: 320}}>
                    <label className="field-label">Способ оплаты</label>
                    <select
                      className="input-control"
                      value={payment}
                      onChange={(e) => setPayment(e.target.value)}
                    >
                      <option value="По карте">По карте</option>
                      <option value="Наличными">Наличными</option>
                    </select>
                  </div>

                  {/* Чекбокс Нужна упаковка */}
                  <label className="check-label">
                    <input
                      type="checkbox"
                      checked={needPackage}
                      onChange={(e) => setNeedPackage(e.target.checked)}
                    />
                    <span>Нужна упаковка</span>
                  </label>

                  {formErrors.items && (
                    <span className="error-text">
                      Выберите хотя бы один товар чекбоксом для оформления
                    </span>
                  )}

                  <div>
                    <button type="submit" className="btn btn-blue">
                      Оформить заказ
                    </button>
                  </div>
                </form>
              </section>
            </div>
          )}
        </>
      )}

      {/* ВКЛАДКА 2: ИСТОРИЯ ЗАКАЗОВ */}
      {activeTab === 'orders' && (
        <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
          {orders.length === 0 ? (
            <p className="p16" style={{color: 'var(--color-text-muted)'}}>
              История заказов пуста
            </p>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                style={{
                  padding: '18px 24px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--color-surface)',
                  fontSize: 16,
                  fontWeight: 500,
                }}
              >
                № {order.id} от {order.date} &nbsp;|&nbsp; {order.itemsCount}{' '}
                товара &nbsp;|&nbsp; {order.totalPrice.toLocaleString('ru-RU')}{' '}
                ₽
              </div>
            ))
          )}
        </div>
      )}

      {/* Pop-up подтверждения удаления */}
      <ConfirmModal
        open={deleteDialog.open}
        message={deleteDialog.text}
        cancelText="Отмена"
        confirmText="Да, удалить"
        onCancel={() => setDeleteDialog({open: false, ids: [], text: ''})}
        onConfirm={confirmDelete}
      />

      {/* Pop-up успешного оформления заказа */}
      <ConfirmModal
        open={Boolean(orderSuccessInfo)}
        title="Спасибо, ваш заказ успешно оформлен!"
        message={
          orderSuccessInfo
            ? `Номер заказа ${orderSuccessInfo.id}. Мы свяжемся с вами в течение 10 минут, чтобы уточнить детали.`
            : ''
        }
        confirmText="Ок"
        onConfirm={() => setOrderSuccessInfo(null)}
      />
    </div>
  );
}
