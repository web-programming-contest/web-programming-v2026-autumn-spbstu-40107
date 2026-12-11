import React from 'react';
import {useNavigate} from 'react-router-dom';
import {useAuth} from '../context/AuthContext';
import {useCart} from '../context/CartContext';

const FALLBACK_SVG =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200' viewBox='0 0 200 200'><rect width='200' height='200' rx='16' fill='%23e6e9f0'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='%237a8194' font-family='sans-serif' font-size='14'>Gadget Hub</text></svg>";

export default function ProductCard({
  product,
  onOpenModal,
  showCartButton = true,
}) {
  const {isAuth} = useAuth();
  const {addItem, updateQuantity, getItemQuantity} = useCart();
  const navigate = useNavigate();

  const qty = getItemQuantity(product.id);

  const handleAdd = (e) => {
    e.stopPropagation();
    if (!isAuth) {
      navigate('/login');
      return;
    }
    addItem(product);
  };

  const handleStep = (e, delta) => {
    e.stopPropagation();
    updateQuantity(product.id, delta);
  };

  return (
    <article
      className="product-card"
      onClick={() => onOpenModal && onOpenModal(product)}
    >
      <div className="product-img-box">
        <img
          src={product.image}
          alt={product.name}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_SVG;
          }}
        />
        {(product.isNew || product.isHit) && (
          <div className="badges-stack">
            {product.isNew && (
              <span className="badge-pill badge-new">Новинка</span>
            )}
            {product.isHit && <span className="badge-pill badge-hit">Хит</span>}
          </div>
        )}
      </div>

      <div className="product-price">
        {product.price.toLocaleString('ru-RU')} ₽
      </div>
      <h3 className="product-title" title={product.name}>
        {product.name}
      </h3>

      <div className="product-rating">
        <span className="star-icon">★</span>
        <span>{product.rating}</span>
      </div>

      {showCartButton && (
        <div className="card-actions">
          {qty === 0 ? (
            <button type="button" className="btn btn-blue" onClick={handleAdd}>
              <span>🛒</span>
              <span>В корзину</span>
            </button>
          ) : (
            <div className="qty-row" onClick={(e) => e.stopPropagation()}>
              <div className="qty-pill-pink">
                <span>🛒</span>
                <span>{qty} шт.</span>
              </div>
              <div className="qty-stepper">
                <button
                  type="button"
                  className="stepper-btn"
                  onClick={(e) => handleStep(e, -1)}
                >
                  −
                </button>
                <span className="stepper-val">{qty}</span>
                <button
                  type="button"
                  className="stepper-btn"
                  onClick={(e) => handleStep(e, 1)}
                >
                  +
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
