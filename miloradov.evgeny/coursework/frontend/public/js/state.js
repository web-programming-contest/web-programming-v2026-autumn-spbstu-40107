const CART_KEY = 'gadget_hub_cart';
const TOKEN_KEY = 'gadget_hub_token';
const USER_KEY = 'gadget_hub_user';

const listeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() {
  listeners.forEach((fn) => fn());
}

export function isAuthenticated() {
  return Boolean(
    sessionStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(USER_KEY),
  );
}

export function getUsername() {
  return sessionStorage.getItem(USER_KEY) || '';
}

export function setAuthSession(username, token) {
  sessionStorage.setItem(USER_KEY, username);
  if (token) {
    sessionStorage.setItem(TOKEN_KEY, token);
  }
  notify();
}

export function clearAuthSession() {
  sessionStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  notify();
}

export function getCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCart(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  notify();
}

export function getCartTotalCount() {
  return getCart().reduce((sum, item) => sum + (item.quantity || 0), 0);
}

export function getProductCartQuantity(productId) {
  const item = getCart().find((i) => i.id === productId);
  return item ? item.quantity : 0;
}

export function addToCart(product) {
  const cart = getCart();
  const existing = cart.find((i) => i.id === product.id);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      quantity: 1,
    });
  }
  saveCart(cart);
}

export function updateCartQuantity(productId, delta) {
  const cart = getCart();
  const idx = cart.findIndex((i) => i.id === productId);
  if (idx === -1) {
    return;
  }

  const nextQty = cart[idx].quantity + delta;
  if (nextQty <= 0) {
    cart.splice(idx, 1);
  } else {
    cart[idx].quantity = nextQty;
  }
  saveCart(cart);
}

export function removeFromCart(productIds) {
  const idSet = new Set(productIds);
  const next = getCart().filter((item) => !idSet.has(item.id));
  saveCart(next);
}

export function clearCart() {
  localStorage.removeItem(CART_KEY);
  notify();
}

export function formatPrice(num) {
  return `${new Intl.NumberFormat('ru-RU').format(num)} ₽`;
}
