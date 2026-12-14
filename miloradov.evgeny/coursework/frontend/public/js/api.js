const API_BASE = 'http://localhost:8080';

function getAuthHeaders() {
  const token = sessionStorage.getItem('gadget_hub_token');
  const headers = {'Content-Type': 'application/json'};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export async function apiLogin(username, password) {
  const res = await fetch(`${API_BASE}/login`, {
    method: 'POST',
    credentials: 'include',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({username, password}),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(
      data.error ||
        'такого пользователя нет, возможно неправильный логин или пароль проверьте данные',
    );
  }
  return data;
}

export async function apiLogout() {
  await fetch(`${API_BASE}/logout`, {
    method: 'POST',
    credentials: 'include',
    headers: getAuthHeaders(),
  }).catch(() => {});
}

export async function apiCheckSession() {
  const res = await fetch(`${API_BASE}/me`, {
    method: 'GET',
    credentials: 'include',
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    return null;
  }
  return res.json();
}

export async function apiGetGoods() {
  const res = await fetch(`${API_BASE}/goods`, {
    method: 'GET',
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error('Не удалось загрузить каталог товаров');
  }
  return res.json();
}

export async function apiGetOrders() {
  const res = await fetch(`${API_BASE}/orders`, {
    method: 'GET',
    credentials: 'include',
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    throw new Error('Не удалось загрузить историю заказов');
  }
  return res.json();
}

export async function apiCreateOrder(orderPayload) {
  const res = await fetch(`${API_BASE}/orders`, {
    method: 'POST',
    credentials: 'include',
    headers: getAuthHeaders(),
    body: JSON.stringify(orderPayload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Ошибка при оформлении заказа');
  }
  return data;
}
