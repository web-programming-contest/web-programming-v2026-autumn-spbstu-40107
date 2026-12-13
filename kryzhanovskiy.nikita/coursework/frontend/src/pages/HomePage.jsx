import {useEffect, useState} from 'react';
import {api} from '../api.js';
import {usePageTitle} from '../lib/usePageTitle.js';
import Carousel from '../components/Carousel.jsx';
import ProductCard from '../components/ProductCard.jsx';
import ProductModal from '../components/ProductModal.jsx';
import {
  FlameIcon,
  MailIcon,
  PhoneIcon,
  PinIcon,
  RefundIcon,
  RocketIcon,
  ShieldIcon,
  SparklesIcon,
} from '../components/Icons.jsx';

const benefits = [
  {
    icon: <RocketIcon />,
    title: 'Утром заказали, вечером получили',
  },
  {
    icon: <RefundIcon />,
    title: 'С товаром что-то не так? Вернём деньги',
  },
  {
    icon: <ShieldIcon />,
    title: 'Только оригинальные товары',
  },
];

export default function HomePage() {
  usePageTitle('Магазин надёжных гаджетов');
  const [showcase, setShowcase] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeProduct, setActiveProduct] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .showcase()
      .then((data) => {
        if (active) {
          setShowcase(data);
          setError('');
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="home-page">
      <div className="container">
        <section className="hero-section" aria-label="Акция Super Sale">
          <img
            className="hero-banner"
            src="/assets/banner.webp"
            alt="Super Sale: умный робот Red solution Reddy Air со скидкой 10%"
          />
        </section>

        {loading ? (
          <div className="page-loader">
            <span className="spinner" aria-hidden="true" />
            <span>Загружаем подборку…</span>
          </div>
        ) : null}

        {error ? (
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
          </div>
        ) : null}

        {showcase ? (
          <>
            <section className="home-section">
              <Carousel
                title="Хиты продаж"
                description="Тысячи покупателей уже одобрили эти товары. Самые популярные, проверенные и надёжные гаджеты!"
                icon={<FlameIcon />}
                items={showcase.hits}
                renderItem={(product) => (
                  <ProductCard
                    product={product}
                    compact
                    onOpen={setActiveProduct}
                  />
                )}
              />
            </section>

            <section className="home-section">
              <Carousel
                title="Новинки"
                description="Их только произвели — они уже у нас! Всё самое новое и свежее на рынке электроники"
                icon={<SparklesIcon />}
                items={showcase.new}
                renderItem={(product) => (
                  <ProductCard
                    product={product}
                    compact
                    onOpen={setActiveProduct}
                  />
                )}
              />
            </section>
          </>
        ) : null}

        <section className="home-section advantages-section">
          <h2 className="section-title">Преимущества</h2>
          <div className="benefits-grid">
            {benefits.map((benefit) => (
              <div className="benefit-card" key={benefit.title}>
                <span className="benefit-icon">{benefit.icon}</span>
                <h3>{benefit.title}</h3>
              </div>
            ))}
          </div>
        </section>

        <section className="home-section contacts-section">
          <h2 className="section-title">Работаем 24/7</h2>
          <div className="contacts-grid">
            <a className="contact-item" href="tel:88006783424">
              <span className="contact-icon">
                <PhoneIcon />
              </span>
              <span>8 (800) 678-34-24</span>
            </a>
            <a className="contact-item" href="mailto:gadget@hub.ru">
              <span className="contact-icon">
                <MailIcon />
              </span>
              <span>gadget@hub.ru</span>
            </a>
            <div className="contact-item">
              <span className="contact-icon">
                <PinIcon />
              </span>
              <span>Санкт-Петербург, ул. Барочная, д. 7, корпус 2</span>
            </div>
          </div>
        </section>
      </div>

      {activeProduct ? (
        <ProductModal
          product={activeProduct}
          onClose={() => setActiveProduct(null)}
        />
      ) : null}
    </div>
  );
}
