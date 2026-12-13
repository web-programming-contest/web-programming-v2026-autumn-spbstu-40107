class ApiError extends Error {
  constructor(message, status, fields) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

async function request(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    credentials: 'include',
    headers: {
      ...(options.body ? {'Content-Type': 'application/json'} : {}),
      ...options.headers,
    },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new ApiError(
      payload?.error?.message ?? 'Не удалось выполнить запрос',
      response.status,
      payload?.error?.fields,
    );
  }

  return payload;
}

export const api = {
  me() {
    return request('/me');
  },
  login(username, password) {
    return request('/login', {method: 'POST', body: {username, password}});
  },
  logout() {
    return request('/logout', {method: 'POST'});
  },
  showcase() {
    return request('/showcase');
  },
  goods(params = {}) {
    const search = new URLSearchParams();
    if (params.sort) {
      search.set('sort', params.sort);
    }
    if (params.order) {
      search.set('order', params.order);
    }
    if (params.page) {
      search.set('page', String(params.page));
    }
    if (params.pageSize) {
      search.set('page_size', String(params.pageSize));
    }
    for (const category of params.categories ?? []) {
      search.append('category', category);
    }
    for (const color of params.colors ?? []) {
      search.append('color', color);
    }
    if (
      params.priceMin !== '' &&
      params.priceMin !== null &&
      params.priceMin !== undefined
    ) {
      search.set('price_min', String(params.priceMin));
    }
    if (
      params.priceMax !== '' &&
      params.priceMax !== null &&
      params.priceMax !== undefined
    ) {
      search.set('price_max', String(params.priceMax));
    }
    return request(`/goods?${search.toString()}`);
  },
  order(payload) {
    return request('/orders', {method: 'POST', body: payload});
  },
  orders() {
    return request('/orders');
  },
};

export {ApiError};
