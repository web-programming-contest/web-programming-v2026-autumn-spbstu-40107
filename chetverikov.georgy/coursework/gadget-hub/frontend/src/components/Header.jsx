import React from 'react';
import {Link, NavLink, useNavigate} from 'react-router-dom';
import {useAuth} from '../context/AuthContext';
import {useCart} from '../context/CartContext';

export default function Header() {
  const {isAuth, logout} = useAuth();
  const {totalCount} = useCart();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="brand-logo">
          <span className="brand-logo-icon">G</span>
          <span>Gadget Hub</span>
        </Link>

        <nav className="header-nav">
          <NavLink
            to="/catalog"
            className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <span>☰</span>
            <span>Каталог</span>
          </NavLink>

          {isAuth ? (
            <>
              <NavLink
                to="/cart"
                className={({isActive}) =>
                  `nav-item ${isActive ? 'active' : ''}`
                }
              >
                <span>🛒</span>
                <span>Корзина</span>
                {totalCount > 0 && (
                  <span className="cart-badge">{totalCount}</span>
                )}
              </NavLink>

              <button type="button" className="nav-item" onClick={handleLogout}>
                <span>↪</span>
                <span>Выйти</span>
              </button>
            </>
          ) : (
            <NavLink
              to="/login"
              className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <span>👤</span>
              <span>Войти</span>
            </NavLink>
          )}
        </nav>
      </div>
    </header>
  );
}
