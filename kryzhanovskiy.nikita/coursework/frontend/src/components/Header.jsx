import {Link, useLocation, useNavigate} from 'react-router-dom';
import {useAuth} from '../AuthContext.jsx';
import {useCart} from '../CartContext.jsx';
import {CartIcon, GridIcon, UserIcon} from './Icons.jsx';

export default function Header() {
  const {user, logout} = useAuth();
  const {count} = useCart();
  const location = useLocation();
  const navigate = useNavigate();

  const isCatalog = location.pathname === '/catalog';
  const isCart =
    location.pathname === '/cart' || location.pathname === '/orders';
  const isLogin = location.pathname === '/login';

  function handleLogout() {
    navigate('/');
    logout().catch(() => {});
  }

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link className="logo" to="/" aria-label="Gadget Hub — на главную">
          <span className="logo-accent">Gadget</span>
          <span>Hub</span>
        </Link>

        <nav className="main-nav" aria-label="Основная навигация">
          <Link
            className={`nav-link${isCatalog ? ' is-active' : ''}`}
            to="/catalog"
          >
            <GridIcon />
            <span>Каталог</span>
          </Link>

          {user ? (
            <>
              <Link
                className={`nav-link${isCart ? ' is-active' : ''}`}
                to="/cart"
              >
                <CartIcon />
                <span>Корзина</span>
                {count > 0 ? <span className="cart-badge">{count}</span> : null}
              </Link>
              <button
                className="nav-link nav-button"
                type="button"
                onClick={handleLogout}
              >
                <UserIcon />
                <span>Выйти</span>
              </button>
            </>
          ) : (
            <Link
              className={`nav-link${isLogin ? ' is-active' : ''}`}
              to="/login"
            >
              <UserIcon />
              <span>Войти</span>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
