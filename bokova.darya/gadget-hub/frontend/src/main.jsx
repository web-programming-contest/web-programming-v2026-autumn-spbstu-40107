import {useState, useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {CartProvider, useCart} from './cart.jsx';
import {useRoute, navigate} from './router.js';
import {api} from './api.js';
import {Field, Modal, Status, useResource} from './shared.jsx';
import {Home, Catalog} from './shop.jsx';
import {Basket} from './basket.jsx';
import './styles.css';

function Header({user, path, logout}) {
  const {count} = useCart();
  function menu(route, text, icon) {
    return (
      <a
        className="menu-link"
        href={`#${route}`}
        aria-current={path === route ? 'page' : undefined}
      >
        {icon === 'cart' ? (
          <i className="cart-icon" />
        ) : (
          <img src={`/assets/icon-${icon}.png`} alt="" />
        )}
        {text}
        {icon === 'cart' && count > 0 && <span className="count">{count}</span>}
      </a>
    );
  }
  return (
    <header>
      <div className="wrap header-inner">
        <a href="#/" aria-label="Gadget Hub — главная">
          <img className="logo" src="/assets/logo.png" alt="Gadget Hub" />
        </a>
        <nav aria-label="Главное меню">
          {menu('/catalog', 'Каталог', 'catalog')}
          {user && menu('/cart', 'Корзина', 'cart')}
          {user ? (
            <button className="menu-link" onClick={logout}>
              <img src="/assets/icon-user.png" alt="" />
              Выйти
            </button>
          ) : (
            menu('/login', 'Войти', 'user')
          )}
        </nav>
      </div>
    </header>
  );
}
function Footer() {
  return (
    <footer>
      <div className="wrap footer-grid">
        <div>
          <a className="footer-brand" href="#/">
            Gadget Hub
          </a>
          <p>Магазин надежных гаджетов</p>
        </div>
        <a className="footer-phone" href="tel:+78006783424">
          <img src="/assets/phone.png" alt="" />8 (800) 678-34-24
        </a>
        <div className="social">
          {[
            ['vk', 'ВКонтакте', 'https://vk.com/'],
            ['telegram', 'Telegram', 'https://telegram.org/'],
            ['whatsapp', 'WhatsApp', 'https://www.whatsapp.com/'],
          ].map(([img, name, url]) => (
            <a key={img} href={url} target="_blank" rel="noreferrer">
              <img src={`/assets/${img}.png`} alt={name} />
            </a>
          ))}
        </div>
        <small>© 2024 ООО «Гаджет Хаб». Все права защищены</small>
      </div>
    </footer>
  );
}
function Login({signedIn}) {
  const [values, set] = useState({username: '', password: ''});
  const [errors, setErrors] = useState({});
  const [popup, setPopup] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (busy) {
      return;
    }
    const invalid = Object.fromEntries(
      Object.entries(values)
        .filter(([, v]) => !v.trim())
        .map(([k]) => [k, 'Заполните обязательное поле']),
    );
    setErrors(invalid);
    if (Object.keys(invalid).length) {
      return;
    }
    setBusy(true);
    try {
      const session = await api('/login', {
        method: 'POST',
        body: {...values, username: values.username.trim()},
      });
      navigate('/');
      signedIn(session.user);
    } catch (error) {
      setPopup(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login-page">
      <section>
        <h1>Добро пожаловать!</h1>
        <form className="login-box" onSubmit={submit} noValidate>
          {[
            ['username', 'Логин'],
            ['password', 'Пароль'],
          ].map(([name, label]) => (
            <Field
              key={name}
              name={name}
              label={label}
              required
              type={name === 'password' ? 'password' : 'text'}
              autoComplete={
                name === 'password' ? 'current-password' : 'username'
              }
              value={values[name]}
              error={errors[name]}
              onChange={(e) => {
                set({...values, [name]: e.target.value});
                setErrors({...errors, [name]: ''});
              }}
            />
          ))}
          <button className="primary" disabled={busy}>
            Войти
          </button>
        </form>
      </section>
      {popup && (
        <Modal title="Не удалось войти" close={() => setPopup('')}>
          <h2>Не удалось войти</h2>
          <p>{popup}</p>
          <button className="primary" onClick={() => setPopup('')}>
            Ок
          </button>
        </Modal>
      )}
    </main>
  );
}

function App({initialUser}) {
  const [user, setUser] = useState(initialUser);
  const [error, setError] = useState('');
  const path = useRoute();
  const protectedPage = ['/cart', '/catalog'].includes(path);
  const shown = !user && protectedPage ? '/login' : path;
  useEffect(() => {
    if (!user && protectedPage && window.location.hash === `#${path}`) {
      window.location.replace('#/login');
    }
    if (user && path === '/login') {
      window.location.replace('#/');
    }
    window.scrollTo(0, 0);
  }, [path, user, protectedPage]);
  useEffect(() => {
    const expire = () => {
      setUser(null);
      navigate('/login');
    };
    window.addEventListener('session-expired', expire);
    return () => window.removeEventListener('session-expired', expire);
  }, []);
  async function logout() {
    try {
      await api('/logout', {method: 'POST'});
      setUser(null);
      navigate('/');
    } catch (e) {
      if (e.status !== 401) {
        setError(e.message);
      }
    }
  }
  return (
    <CartProvider key={user || 'guest'} user={user}>
      <Header path={shown} user={user} logout={logout} />
      {shown === '/login' ? (
        <Login signedIn={setUser} />
      ) : shown === '/catalog' ? (
        <Catalog />
      ) : shown === '/cart' ? (
        <Basket />
      ) : (
        <Home user={user} />
      )}
      <Footer />
      {error && (
        <Modal title="Ошибка" close={() => setError('')}>
          <p>{error}</p>
        </Modal>
      )}
    </CartProvider>
  );
}
function Boot() {
  const state = useResource('/session');
  return state.data ? (
    <App initialUser={state.data.user} />
  ) : (
    <main className="wrap">
      <Status resource={state} />
    </main>
  );
}
createRoot(document.getElementById('root')).render(<Boot />);
