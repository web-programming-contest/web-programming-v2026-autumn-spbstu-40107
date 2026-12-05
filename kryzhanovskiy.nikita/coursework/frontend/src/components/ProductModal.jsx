import {Link, useNavigate} from 'react-router-dom';
import {useAuth} from '../AuthContext.jsx';
import {useCart} from '../CartContext.jsx';
import {formatPrice} from '../lib/format.js';
import {CartIcon} from './Icons.jsx';
import Modal from './Modal.jsx';
import QuantityControl from './QuantityControl.jsx';
import Rating from './Rating.jsx';

export default function ProductModal({product, onClose}) {
  const {user} = useAuth();
  const {getQuantity, add, setQuantity} = useCart();
  const navigate = useNavigate();
  const quantity = getQuantity(product.id);

  function handleAdd() {
    if (!user) {
      onClose();
      navigate('/login', {state: {from: '/catalog'}});
      return;
    }
    add(product);
  }

  return (
    <Modal
      onClose={onClose}
      className="product-modal"
      labelledBy="product-modal-title"
    >
      <div className="product-modal-grid">
        <div className="product-modal-visual">
          <div className="product-labels product-modal-labels">
            {product.isNew ? (
              <span className="product-label label-new">Новинка</span>
            ) : null}
            {product.isHit ? (
              <span className="product-label label-hit">Хит</span>
            ) : null}
          </div>
          <img src={product.image} alt="" />
        </div>

        <div className="product-modal-content">
          <h2 className="product-modal-name" id="product-modal-title">
            {product.name}
          </h2>
          <Rating value={product.rating} />
          <p className="product-modal-description">{product.description}</p>

          <h3 className="product-modal-subtitle">Характеристики</h3>
          <dl className="spec-list">
            {Object.entries(product.specs).map(([label, value]) => (
              <div className="spec-row" key={label}>
                <dt>{label}</dt>
                <span className="spec-leader" aria-hidden="true" />
                <dd>{value}</dd>
              </div>
            ))}
          </dl>

          <div className="product-modal-buy">
            <div className="product-modal-price">
              {formatPrice(product.price)}
            </div>
            {quantity > 0 ? (
              <QuantityControl
                value={quantity}
                onChange={(next) => setQuantity(product.id, next)}
                label={product.name}
              />
            ) : (
              <button
                className="button button-primary"
                type="button"
                onClick={handleAdd}
              >
                <CartIcon size={15} />
                {user ? 'В корзину' : 'Войти, чтобы купить'}
              </button>
            )}
          </div>

          {quantity > 0 ? (
            <div className="product-modal-cart-row">
              <span className="in-cart-hint">В корзине {quantity} шт.</span>
              <Link
                className="text-link product-modal-cart-link"
                to="/cart"
                onClick={onClose}
              >
                <CartIcon size={15} />
                Перейти в корзину
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
