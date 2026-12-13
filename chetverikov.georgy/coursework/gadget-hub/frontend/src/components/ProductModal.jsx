import React, {useEffect} from 'react';
import {useAuth} from '../context/AuthContext';
import {useCart} from '../context/CartContext';
import {useNavigate} from 'react-router-dom';

const FALLBACK_SVG =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='260' height='260' viewBox='0 0 260 260'><rect width='260' height='260' rx='16' fill='%23e6e9f0'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='%237a8194' font-family='sans-serif' font-size='16'>Gadget Hub</text></svg>";

export default function ProductModal({product, onClose}) {
  const {isAuth} = useAuth();
  const {addItem, updateQuantity, getItemQuantity} = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    if (!product) {
      return;
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) {
    return null;
  }

  const qty = getItemQuantity(product.id);

  const handleAdd = () => {
    if (!isAuth) {
      onClose();
      navigate('/login');
      return;
    }
    addItem(product);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="Закрыть"
        >
          ×
        </button>

        <div
          style={{display: 'grid', gridTemplateColumns: '280px 1fr', gap: 28}}
        >
          <div
            className="product-img-box"
            style={{height: 280, marginBottom: 0}}
          >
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
                {product.isHit && (
                  <span className="badge-pill badge-hit">Хит</span>
                )}
              </div>
            )}
          </div>

          <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
            <h2 className="h20">{product.name}</h2>

            <div className="product-rating" style={{marginBottom: 0}}>
              <span className="star-icon">★</span>
              <span>{product.rating}</span>
            </div>

            <p className="p14" style={{color: 'var(--color-text)'}}>
              {product.description}
            </p>

            {product.specs && (
              <div style={{marginTop: 4}}>
                <div className="h16" style={{marginBottom: 8}}>
                  Характеристики
                </div>
                <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
                  {Object.entries(product.specs).map(([key, val]) => (
                    <div
                      key={key}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 13,
                        borderBottom: '1px solid #eef1f6',
                        paddingBottom: 4,
                      }}
                    >
                      <span style={{color: 'var(--color-text-muted)'}}>
                        {key}
                      </span>
                      <span style={{fontWeight: 500}}>{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div
              style={{
                marginTop: 'auto',
                paddingTop: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              <div className="h24">
                {product.price.toLocaleString('ru-RU')} ₽
              </div>

              {qty === 0 ? (
                <button
                  type="button"
                  className="btn btn-blue"
                  onClick={handleAdd}
                >
                  <span>🛒</span>
                  <span>В корзину</span>
                </button>
              ) : (
                <div className="qty-row" style={{width: 240}}>
                  <div className="qty-pill-pink">
                    <span>🛒</span>
                    <span>В корзине {qty} шт.</span>
                  </div>
                  <div className="qty-stepper">
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => updateQuantity(product.id, -1)}
                    >
                      −
                    </button>
                    <span className="stepper-val">{qty}</span>
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => updateQuantity(product.id, 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
