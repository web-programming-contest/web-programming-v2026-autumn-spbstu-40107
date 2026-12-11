import React, {useEffect, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {api} from '../api/client';
import Carousel from '../components/Carousel';
import ProductModal from '../components/ProductModal';

export default function HomePage() {
  const [goods, setGoods] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .getGoods()
      .then(setGoods)
      .catch(() => setGoods([]));
  }, []);

  const hits = goods.filter((g) => g.isHit);
  const news = goods.filter((g) => g.isNew);
  const promoRobot = goods.find((g) => g.id === 3);

  return (
    <div className="container" style={{paddingTop: 28}}>
      {/* Промо-баннер SUPER SALE */}
      <section
        onClick={() => promoRobot && setSelectedProduct(promoRobot)}
        style={{
          background:
            'linear-gradient(120deg, #00c6ff 0%, #1652f0 55%, #112266 100%)',
          borderRadius: 'var(--radius-lg)',
          padding: '44px 56px',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer',
          marginBottom: 56,
        }}
      >
        <div>
          <div
            style={{
              fontSize: 52,
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: 1,
            }}
          >
            SUPER
            <br />
            SALE
          </div>
          <p className="p16" style={{marginTop: 14, opacity: 0.92}}>
            Умный робот-друг Red solution Reddy Air
          </p>
        </div>

        <div
          style={{
            background: '#ffe600',
            color: '#1c1e26',
            padding: '18px 26px',
            borderRadius: 'var(--radius-lg)',
            textAlign: 'center',
            transform: 'rotate(-3deg)',
          }}
        >
          <div
            style={{color: 'var(--color-pink)', fontWeight: 700, fontSize: 22}}
          >
            -10%
          </div>
          <div style={{fontSize: 26, fontWeight: 700}}>27 990 ₽</div>
          <div
            style={{fontSize: 15, textDecoration: 'line-through', opacity: 0.7}}
          >
            31 100 ₽
          </div>
        </div>

        <button
          type="button"
          className="btn btn-pink"
          onClick={(e) => {
            e.stopPropagation();
            navigate('/catalog');
          }}
        >
          Перейти в каталог
        </button>
      </section>

      {/* Хиты продаж */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: '260px 1fr',
          gap: 24,
          alignItems: 'center',
          marginBottom: 56,
        }}
      >
        <div>
          <h2 className="h24" style={{marginBottom: 12}}>
            Хиты продаж
          </h2>
          <p className="p14" style={{color: 'var(--color-text-muted)'}}>
            Тысячи покупателей уже одобрили эти товары. Самые популярные,
            проверенные и надежные гаджеты!
          </p>
        </div>
        <Carousel products={hits} onOpenModal={setSelectedProduct} />
      </section>

      {/* Новинки */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: '260px 1fr',
          gap: 24,
          alignItems: 'center',
          marginBottom: 64,
        }}
      >
        <div>
          <h2 className="h24" style={{marginBottom: 12}}>
            Новинки
          </h2>
          <p className="p14" style={{color: 'var(--color-text-muted)'}}>
            Их только произвели — они уже у нас! Все самое новое и свежее на
            рынке электроники.
          </p>
        </div>
        <Carousel products={news} onOpenModal={setSelectedProduct} />
      </section>

      {/* Преимущества */}
      <section style={{marginBottom: 64}}>
        <h2 className="h24" style={{marginBottom: 24}}>
          Преимущества
        </h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 20,
          }}
        >
          {[
            {icon: '🚚', text: 'Утром заказали, вечером получили'},
            {icon: '💳', text: 'С товаром что-то не так? Вернем деньги'},
            {icon: '👍', text: 'Только оригинальные товары'},
            {icon: '🕒', text: 'Работаем 24/7'},
          ].map((adv) => (
            <div
              key={adv.text}
              style={{
                background: 'var(--color-surface)',
                borderRadius: 'var(--radius-lg)',
                padding: 24,
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <span style={{fontSize: 28}}>{adv.icon}</span>
              <div className="h16">{adv.text}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Блок контактов компании */}
      <section
        style={{
          background: 'var(--color-surface)',
          borderRadius: 'var(--radius-lg)',
          padding: 32,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <h2 className="h24" style={{marginBottom: 12}}>
            Контакты
          </h2>
          <p className="p16" style={{marginBottom: 6}}>
            <strong>Адрес:</strong> Санкт-Петербург, ул. Барочная, д. 7, корпус
            2
          </p>
          <p className="p16" style={{marginBottom: 6}}>
            <strong>Телефон:</strong> 8 (800) 678-34-24
          </p>
          <p className="p16">
            <strong>E-mail:</strong> gadget@hub.ru
          </p>
        </div>
        <div
          style={{
            width: 360,
            height: 150,
            borderRadius: 'var(--radius-md)',
            background: '#dce4f5',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--color-blue)',
            fontWeight: 600,
          }}
        >
          📍 Санкт-Петербург, ул. Барочная, 7к2
        </div>
      </section>

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
}
