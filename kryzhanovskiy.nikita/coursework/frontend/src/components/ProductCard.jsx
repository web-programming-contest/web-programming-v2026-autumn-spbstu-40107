import {useNavigate} from 'react-router-dom';
import {useAuth} from '../AuthContext.jsx';
import {useCart} from '../CartContext.jsx';
import {formatPrice} from '../lib/format.js';
import {CartIcon} from './Icons.jsx';
import QuantityControl from './QuantityControl.jsx';
import Rating from './Rating.jsx';

export default function ProductCard({product, onOpen, compact = false}) {
  const {user} = useAuth();
  const {getQuantity, add, setQuantity} = useCart();
  const navigate = useNavigate();
  const quantity = getQuantity(product.id);

  function handleOpen() {
    if (onOpen) {
      onOpen(product);
    }
  }

  function handleKeyDown(event) {
    if (
      (event.key === 'Enter' || event.key === ' ') &&
      event.target === event.currentTarget
    ) {
      event.preventDefault();
      handleOpen();
    }
  }

  function handleAdd() {
    if (!user) {
      navigate('/login', {state: {from: '/catalog'}});
      return;
    }
    add(product);
  }

  return (
    <article
      className={`product-card${compact ? ' product-card-compact' : ''}`}
      onClick={handleOpen}
      onKeyDown={handleKeyDown}
      role={onOpen ? 'button' : undefined}
      tabIndex={onOpen ? 0 : undefined}
    >
      <div className="product-labels">
        {product.isNew ? (
          <span className="product-label label-new">Новинка</span>
        ) : null}
        {product.isHit ? (
          <span className="product-label label-hit">Хит</span>
        ) : null}
      </div>

      <div className="product-image-wrap">
        <img
          className="product-image"
          src={product.image}
          alt=""
          loading="lazy"
        />
      </div>

      <div className="product-price">{formatPrice(product.price)}</div>
      <h3 className="product-name">{product.name}</h3>
      <Rating value={product.rating} />

      {compact ? null : (
        <div
          className="product-actions"
          onClick={(event) => event.stopPropagation()}
        >
          {quantity > 0 ? (
            <div className="in-cart-row">
              <span className="in-cart-pill">
                <CartIcon size={14} />
                {quantity} шт.
              </span>
              <QuantityControl
                value={quantity}
                onChange={(next) => setQuantity(product.id, next)}
                label={product.name}
              />
            </div>
          ) : (
            <button
              className="button button-primary product-add"
              type="button"
              onClick={handleAdd}
            >
              <CartIcon size={15} />В корзину
            </button>
          )}
        </div>
      )}
    </article>
  );
}
