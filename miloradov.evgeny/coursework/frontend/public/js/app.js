import {apiCheckSession, apiLogout} from './api.js';
import {
  isAuthenticated,
  setAuthSession,
  clearAuthSession,
  subscribe,
} from './state.js';
import {renderHeader, renderFooter} from './components.js';
import {
  renderHomePage,
  renderLoginPage,
  renderCatalogPage,
  renderCartPage,
} from './pages.js';

function getCurrentPath() {
  const path = window.location.pathname || '/';
  return path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;
}

async function handleLogout() {
  await apiLogout();
  clearAuthSession();
  navigate('/');
}

function renderLayout() {
  const path = getCurrentPath();
  renderHeader(path, navigate, handleLogout);
  renderFooter(navigate);
}

function renderRoute() {
  let path = getCurrentPath();
  const loggedIn = isAuthenticated();

  // Access control (p. 4.2): unauthenticated user can only visit '/' and '/login'
  if (!loggedIn && (path === '/catalog' || path === '/cart')) {
    window.history.replaceState({}, '', '/login');
    path = '/login';
  }

  if (loggedIn && path === '/login') {
    window.history.replaceState({}, '', '/');
    path = '/';
  }

  renderLayout();

  const mainEl = document.getElementById('app-main');
  switch (path) {
    case '/login':
      renderLoginPage(mainEl, navigate);
      break;
    case '/catalog':
      renderCatalogPage(mainEl);
      break;
    case '/cart':
      renderCartPage(mainEl, navigate);
      break;
    case '/':
    default:
      renderHomePage(mainEl, navigate);
      break;
  }
}

export function navigate(to) {
  const current = getCurrentPath();
  if (current !== to) {
    window.history.pushState({}, '', to);
  }
  renderRoute();
  window.scrollTo(0, 0);
}

subscribe(() => {
  renderLayout();
});

window.addEventListener('popstate', () => {
  renderRoute();
});

async function bootstrap() {
  // Sync backend session if active
  const sessionUser = await apiCheckSession().catch(() => null);
  if (sessionUser && sessionUser.username) {
    setAuthSession(
      sessionUser.username,
      sessionStorage.getItem('gadget_hub_token'),
    );
  } else if (isAuthenticated()) {
    // Backend restarted -> clear stale frontend session so auth state stays consistent
    clearAuthSession();
  }
  renderRoute();
}

bootstrap();
