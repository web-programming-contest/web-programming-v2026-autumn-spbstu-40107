import {shopAddress, shopPhone, shopPhoneHref} from './contacts.js';
import {apiGetGoods, apiLogin, apiGetOrders, apiCreateOrder} from './api.js';
import {
  isAuthenticated,
  setAuthSession,
  getCart,
  getProductCartQuantity,
  addToCart,
  updateCartQuantity,
  removeFromCart,
  clearCart,
  formatPrice,
} from './state.js';
import {
  showAlertModal,
  showConfirmModal,
  showProductModal,
} from './components.js';

let cachedGoods = null;

async function ensureGoods() {
  if (!cachedGoods) {
    cachedGoods = await apiGetGoods();
  }
  return cachedGoods;
}

/* ==================== 1. HOME PAGE (p. 4.3) ==================== */
export async function renderHomePage(container, onNavigate) {
  container.innerHTML = `<div class="container"><p>Загрузка витрины...</p></div>`;

  let goods = [];
  try {
    goods = await ensureGoods();
  } catch (err) {
    container.innerHTML = `<div class="container"><div class="empty-state-box"><p>${err.message}</p></div></div>`;
    return;
  }

  const hits = goods.filter((g) => g.isHit);
  const news = goods.filter((g) => g.isNew);

  let hitOffset = 0;
  let newOffset = 0;
  const VISIBLE_COUNT = 4;

  function getCircularSlice(list, offset, count) {
    if (list.length === 0) {
      return [];
    }
    const result = [];
    for (let i = 0; i < Math.min(count, list.length); i++) {
      const idx = (((offset + i) % list.length) + list.length) % list.length;
      result.push(list[idx]);
    }
    return result;
  }

  function renderCarouselCards(items) {
    return items
      .map(
        (item) => `
        <article class="product-card" data-product-id="${item.id}">
          <div class="product-img-wrap">
            <img src="${item.image}" alt="${item.name}" />
          </div>
          <h3 class="product-title">${item.name}</h3>
          <div class="product-rating">
            <span class="star-icon">★</span>
            <strong>${item.rating.toFixed(1)}</strong>
            <span>/ 5.0</span>
          </div>
          <div class="product-bottom">
            <span class="product-price">${formatPrice(item.price)}</span>
          </div>
        </article>
      `,
      )
      .join('');
  }

  container.innerHTML = `
    <div class="container">
      <section class="hero-banner">
        <div>
          <h1>Технологии для жизни <em>и работы.</em></h1>
          <p>Смартфоны, умные часы и аудиотехника с официальной гарантией и быстрой доставкой.</p>
          <a href="/catalog" data-link class="btn btn-primary">Перейти в каталог <span aria-hidden="true">→</span></a>
        </div>
        <div class="hero-art" aria-hidden="true"><img src="/assets/images/goods/image_3.png" alt="" /></div>
      </section>

      <section class="section-block">
        <div class="section-header">
          <h2 class="section-title">Хиты продаж</h2>
          <div class="carousel-controls">
            <button type="button" class="carousel-btn" id="hits-prev" title="Назад">&larr;</button>
            <button type="button" class="carousel-btn" id="hits-next" title="Вперед">&rarr;</button>
          </div>
        </div>
        <div class="carousel-grid" id="hits-carousel"></div>
      </section>

      <section class="section-block">
        <div class="section-header">
          <h2 class="section-title">Новинки</h2>
          <div class="carousel-controls">
            <button type="button" class="carousel-btn" id="news-prev" title="Назад">&larr;</button>
            <button type="button" class="carousel-btn" id="news-next" title="Вперед">&rarr;</button>
          </div>
        </div>
        <div class="carousel-grid" id="news-carousel"></div>
      </section>

      <section class="section-block">
        <div class="section-header">
          <h2 class="section-title">Наши преимущества</h2>
        </div>
        <div class="advantages-grid">
          <div class="advantage-card">
            <div class="advantage-icon">⚡</div>
            <h3>Доставка в день заказа</h3>
            <p>Курьерская доставка по Нью-Йорку в течение 3 часов после подтверждения.</p>
          </div>
          <div class="advantage-card">
            <div class="advantage-icon">✓</div>
            <h3>Оригинальные товары</h3>
            <p>Только сертифицированная техника от проверенных производителей с заводской пломбой.</p>
          </div>
          <div class="advantage-card">
            <div class="advantage-icon">🛡</div>
            <h3>Гарантия 12 месяцев</h3>
            <p>Полное гарантийное обслуживание и обмен в собственном сервисном центре.</p>
          </div>
          <div class="advantage-card">
            <div class="advantage-icon">💳</div>
            <h3>Удобная оплата</h3>
            <p>Оплата банковской картой или наличными при получении заказа.</p>
          </div>
        </div>
      </section>

      <section class="section-block" style="margin-bottom: 0;">
        <div class="section-header">
          <h2 class="section-title">Контакты компании</h2>
        </div>
        <div class="contacts-card">
          <div class="contact-item">
            <h4>Адрес магазина и самовывоза</h4>
            <p>${shopAddress}</p>
          </div>
          <div class="contact-item">
            <h4>Телефон поддержки</h4>
            <p><a href="${shopPhoneHref}">${shopPhone}</a></p>
          </div>
          <div class="contact-item">
            <h4>Режим работы и почта</h4>
            <p>Ежедневно 10:00 – 21:00 · info@gadgethub.ru</p>
          </div>
        </div>
      </section>
    </div>
  `;

  container.querySelectorAll('[data-link]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      onNavigate(el.getAttribute('href'));
    });
  });

  function updateCarousels() {
    const hitsEl = document.getElementById('hits-carousel');
    const newsEl = document.getElementById('news-carousel');
    hitsEl.innerHTML = renderCarouselCards(
      getCircularSlice(hits, hitOffset, VISIBLE_COUNT),
    );
    newsEl.innerHTML = renderCarouselCards(
      getCircularSlice(news, newOffset, VISIBLE_COUNT),
    );

    container.querySelectorAll('.product-card').forEach((card) => {
      card.addEventListener('click', () => {
        if (!isAuthenticated()) {
          onNavigate('/login');
          return;
        }
        const id = Number(card.dataset.productId);
        const prod = goods.find((g) => g.id === id);
        if (prod) {
          showProductModal(prod);
        }
      });
    });
  }

  document.getElementById('hits-prev').addEventListener('click', () => {
    hitOffset -= 1;
    updateCarousels();
  });
  document.getElementById('hits-next').addEventListener('click', () => {
    hitOffset += 1;
    updateCarousels();
  });
  document.getElementById('news-prev').addEventListener('click', () => {
    newOffset -= 1;
    updateCarousels();
  });
  document.getElementById('news-next').addEventListener('click', () => {
    newOffset += 1;
    updateCarousels();
  });

  updateCarousels();
}

/* ==================== 2. LOGIN PAGE (p. 4.2) ==================== */
export function renderLoginPage(container, onNavigate) {
  container.innerHTML = `
    <div class="container">
      <div class="login-box">
        <h1>Вход в систему</h1>
        <p class="login-subtitle">Авторизуйтесь, чтобы получить доступ к каталогу и корзине.</p>
        <form id="login-form" novalidate>
          <div class="form-group">
            <label class="form-label" for="login-username">Имя пользователя</label>
            <input type="text" id="login-username" class="form-control" placeholder="Введите логин" />
            <span class="error-text" id="login-username-err" style="display:none;">Заполните обязательное поле</span>
          </div>

          <div class="form-group">
            <label class="form-label" for="login-password">Пароль</label>
            <input type="password" id="login-password" class="form-control" placeholder="Введите пароль" />
            <span class="error-text" id="login-password-err" style="display:none;">Заполните обязательное поле</span>
          </div>

          <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 8px;">Войти</button>
        </form>

        <div class="login-hint">
          Тестовые аккаунты: <strong>admin</strong> / <strong>password</strong> или <strong>student</strong> / <strong>12345</strong>
        </div>
      </div>
    </div>
  `;

  const form = document.getElementById('login-form');
  const userInput = document.getElementById('login-username');
  const passInput = document.getElementById('login-password');
  const userErr = document.getElementById('login-username-err');
  const passErr = document.getElementById('login-password-err');

  userInput.addEventListener('input', () => {
    userInput.classList.remove('invalid');
    userErr.style.display = 'none';
  });
  passInput.addEventListener('input', () => {
    passInput.classList.remove('invalid');
    passErr.style.display = 'none';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = userInput.value.trim();
    const password = passInput.value.trim();

    let valid = true;
    if (!username) {
      userInput.classList.add('invalid');
      userErr.style.display = 'block';
      valid = false;
    }
    if (!password) {
      passInput.classList.add('invalid');
      passErr.style.display = 'block';
      valid = false;
    }
    if (!valid) {
      return;
    }

    try {
      const res = await apiLogin(username, password);
      setAuthSession(res.username, res.token);
      onNavigate('/');
    } catch (err) {
      showAlertModal('Ошибка авторизации', err.message);
    }
  });
}

/* ==================== 3. CATALOG PAGE (p. 4.4) ==================== */
export async function renderCatalogPage(container) {
  container.innerHTML = `<div class="container"><p>Загрузка каталога...</p></div>`;

  let goods = [];
  try {
    goods = await ensureGoods();
  } catch (err) {
    container.innerHTML = `<div class="container"><div class="empty-state-box"><p>${err.message}</p></div></div>`;
    return;
  }

  const allCategories = [...new Set(goods.map((g) => g.category))];
  const allColors = [...new Set(goods.map((g) => g.color))];

  // Catalog state
  const filterState = {
    priceFrom: '',
    priceTo: '',
    categories: new Set(),
    colors: new Set(),
  };

  // Sorting: default = newest first (p. 4.4.2)
  const sortState = {
    field: 'new', // 'new' | 'price' | 'popularity'
    dir: 'desc', // 'desc' | 'asc'
  };

  let currentPage = 1;
  const ITEMS_PER_PAGE = 6; // 2 rows of 3 cards

  container.innerHTML = `
    <div class="container">
      <h1 style="margin: 0 0 20px; font-size: 26px;">Каталог товаров</h1>

      <div class="catalog-layout">
        <div>
          <div class="sort-bar">
            <div class="sort-options">
              <span class="sort-label">Сортировать:</span>
              <button type="button" class="sort-chip active" data-sort="new">По новизне</button>
              <button type="button" class="sort-chip" data-sort="price">По цене</button>
              <button type="button" class="sort-chip" data-sort="popularity">По популярности</button>
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="sort-dir-btn">По убыванию &darr;</button>
          </div>

          <div id="catalog-content"></div>
          <div id="catalog-pagination" class="pagination"></div>
        </div>

        <aside class="filters-card">
          <h3>Фильтры</h3>

          <div class="filter-group">
            <div class="filter-group-title">Цена, ₽</div>
            <div class="price-inputs">
              <input type="number" id="filter-price-from" class="form-control" placeholder="От" min="0" />
              <input type="number" id="filter-price-to" class="form-control" placeholder="До" min="0" />
            </div>
          </div>

          <div class="filter-group">
            <div class="filter-group-title">Тип товара</div>
            <div class="checkbox-list" id="filter-categories">
              ${allCategories
                .map(
                  (cat) => `
                  <label class="checkbox-item">
                    <input type="checkbox" value="${cat}" />
                    <span>${cat}</span>
                  </label>
                `,
                )
                .join('')}
            </div>
          </div>

          <div class="filter-group">
            <div class="filter-group-title">Цвет</div>
            <div class="checkbox-list" id="filter-colors">
              ${allColors
                .map(
                  (col) => `
                  <label class="checkbox-item">
                    <input type="checkbox" value="${col}" />
                    <span>${col}</span>
                  </label>
                `,
                )
                .join('')}
            </div>
          </div>

          <div class="filter-actions">
            <button type="button" class="btn btn-primary" id="apply-filters-btn">Показать</button>
            <button type="button" class="btn btn-outline" id="reset-filters-btn">Сбросить фильтры</button>
          </div>
        </aside>
      </div>
    </div>
  `;

  function getProcessedGoods() {
    let list = [...goods];

    // Price filter
    const minP =
      filterState.priceFrom !== '' ? Number(filterState.priceFrom) : null;
    const maxP =
      filterState.priceTo !== '' ? Number(filterState.priceTo) : null;
    if (minP !== null && !Number.isNaN(minP)) {
      list = list.filter((g) => g.price >= minP);
    }
    if (maxP !== null && !Number.isNaN(maxP)) {
      list = list.filter((g) => g.price <= maxP);
    }

    // Category filter: empty set OR all selected => show all (p. 4.4.1)
    if (
      filterState.categories.size > 0 &&
      filterState.categories.size < allCategories.length
    ) {
      list = list.filter((g) => filterState.categories.has(g.category));
    }

    // Color filter: empty set OR all selected => show all (p. 4.4.1)
    if (
      filterState.colors.size > 0 &&
      filterState.colors.size < allColors.length
    ) {
      list = list.filter((g) => filterState.colors.has(g.color));
    }

    // Sorting (p. 4.4.2)
    const mult = sortState.dir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      if (sortState.field === 'price') {
        return (a.price - b.price) * mult;
      }
      if (sortState.field === 'popularity') {
        if (a.rating !== b.rating) {
          return (a.rating - b.rating) * mult;
        }
        return ((a.isHit ? 1 : 0) - (b.isHit ? 1 : 0)) * mult;
      }
      // Default: 'new' (новинки отображаются первыми при desc)
      const aNew = a.isNew ? 1 : 0;
      const bNew = b.isNew ? 1 : 0;
      if (aNew !== bNew) {
        return (aNew - bNew) * mult;
      }
      return (a.id - b.id) * mult;
    });

    return list;
  }

  function renderPagination(totalPages) {
    const pagEl = document.getElementById('catalog-pagination');
    if (totalPages <= 1) {
      pagEl.innerHTML = '';
      return;
    }

    const items = Array.from({length: totalPages}, (_, index) => index + 1);
    pagEl.innerHTML = items
      .map(
        (page) =>
          `<button type="button" class="page-btn ${page === currentPage ? 'active' : ''}" data-page="${page}">${page}</button>`,
      )
      .join('');

    pagEl.querySelectorAll('[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentPage = Number(btn.dataset.page);
        renderGrid();
      });
    });
  }

  function renderGrid() {
    const contentEl = document.getElementById('catalog-content');
    const filtered = getProcessedGoods();

    if (filtered.length === 0) {
      contentEl.innerHTML = `<div class="empty-catalog">Товары по вашему запросу не найдены</div>`;
      document.getElementById('catalog-pagination').innerHTML = '';
      return;
    }

    const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
    if (currentPage > totalPages) {
      currentPage = totalPages;
    }

    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const pageItems = filtered.slice(start, start + ITEMS_PER_PAGE);

    contentEl.innerHTML = `
      <div class="catalog-grid">
        ${pageItems
          .map((item) => {
            const qty = getProductCartQuantity(item.id);
            const badges = [];
            if (item.isNew) {
              badges.push('<span class="badge badge-new">Новинка</span>');
            }
            if (item.isHit) {
              badges.push('<span class="badge badge-hit">Хит</span>');
            }

            return `
              <article class="product-card" data-product-id="${item.id}">
                ${badges.length ? `<div class="product-badges">${badges.join('')}</div>` : ''}
                <div class="product-img-wrap">
                  <img src="${item.image}" alt="${item.name}" />
                </div>
                <h3 class="product-title">${item.name}</h3>
                <div class="product-rating">
                  <span class="star-icon">★</span>
                  <strong>${item.rating.toFixed(1)}</strong>
                  <span>/ 5.0</span>
                </div>
                <div class="product-bottom">
                  <span class="product-price">${formatPrice(item.price)}</span>
                  <div class="card-cart-action" data-stop-modal>
                    ${
                      qty > 0
                        ? `
                          <div class="qty-control">
                            <button type="button" class="qty-btn" data-dec="${item.id}">−</button>
                            <span class="qty-val">${qty}</span>
                            <button type="button" class="qty-btn" data-inc="${item.id}">+</button>
                          </div>
                        `
                        : `<button type="button" class="btn btn-primary btn-sm" data-add="${item.id}">В корзину</button>`
                    }
                  </div>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    `;

    // Bind card modal opening
    contentEl.querySelectorAll('.product-card').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('[data-stop-modal]')) {
          return;
        }
        const id = Number(card.dataset.productId);
        const prod = goods.find((g) => g.id === id);
        if (prod) {
          showProductModal(prod, () => renderGrid());
        }
      });
    });

    // Bind add / inc / dec
    contentEl.querySelectorAll('[data-add]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = Number(btn.dataset.add);
        const prod = goods.find((g) => g.id === id);
        if (prod) {
          addToCart(prod);
          renderGrid();
        }
      });
    });

    contentEl.querySelectorAll('[data-inc]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        updateCartQuantity(Number(btn.dataset.inc), 1);
        renderGrid();
      });
    });

    contentEl.querySelectorAll('[data-dec]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        updateCartQuantity(Number(btn.dataset.dec), -1);
        renderGrid();
      });
    });

    renderPagination(totalPages);
  }

  // Sort listeners
  container.querySelectorAll('[data-sort]').forEach((chip) => {
    chip.addEventListener('click', () => {
      container
        .querySelectorAll('[data-sort]')
        .forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      sortState.field = chip.dataset.sort;
      if (sortState.field === 'price') {
        sortState.dir = 'asc';
      } else {
        sortState.dir = 'desc';
      }
      updateSortDirButton();
      currentPage = 1;
      renderGrid();
    });
  });

  const sortDirBtn = document.getElementById('sort-dir-btn');
  function updateSortDirButton() {
    sortDirBtn.innerHTML =
      sortState.dir === 'desc' ? 'По убыванию &darr;' : 'По возрастанию &uarr;';
  }

  sortDirBtn.addEventListener('click', () => {
    sortState.dir = sortState.dir === 'desc' ? 'asc' : 'desc';
    updateSortDirButton();
    currentPage = 1;
    renderGrid();
  });

  // Filter listeners
  document.getElementById('apply-filters-btn').addEventListener('click', () => {
    filterState.priceFrom = document
      .getElementById('filter-price-from')
      .value.trim();
    filterState.priceTo = document
      .getElementById('filter-price-to')
      .value.trim();

    filterState.categories.clear();
    document
      .querySelectorAll('#filter-categories input:checked')
      .forEach((cb) => {
        filterState.categories.add(cb.value);
      });

    filterState.colors.clear();
    document.querySelectorAll('#filter-colors input:checked').forEach((cb) => {
      filterState.colors.add(cb.value);
    });

    currentPage = 1;
    renderGrid();
  });

  document.getElementById('reset-filters-btn').addEventListener('click', () => {
    document.getElementById('filter-price-from').value = '';
    document.getElementById('filter-price-to').value = '';
    document
      .querySelectorAll('#filter-categories input, #filter-colors input')
      .forEach((cb) => {
        cb.checked = false;
      });

    filterState.priceFrom = '';
    filterState.priceTo = '';
    filterState.categories.clear();
    filterState.colors.clear();
    currentPage = 1;
    renderGrid();
  });

  renderGrid();
}

/* ==================== 4. CART & ORDERS PAGE (p. 4.5) ==================== */
export function renderCartPage(container, onNavigate) {
  let activeTab = 'cart'; // 'cart' | 'history'
  let selectedIds = new Set();
  let orderSuccess = false;

  // Preserve form draft across cart quantity updates
  const formDraft = {
    email: '',
    phone: '',
    deliveryType: 'pickup',
    address: '',
    paymentMethod: 'По карте',
    needPackaging: false,
  };

  function renderTabs() {
    container.innerHTML = `
      <div class="container">
        <div class="tabs-bar">
          <button type="button" class="tab-btn ${activeTab === 'cart' ? 'active' : ''}" id="tab-cart">Корзина</button>
          <button type="button" class="tab-btn ${activeTab === 'history' ? 'active' : ''}" id="tab-history">История заказов</button>
        </div>
        <div id="tab-content"></div>
      </div>
    `;

    document.getElementById('tab-cart').addEventListener('click', () => {
      activeTab = 'cart';
      renderTabs();
    });

    document.getElementById('tab-history').addEventListener('click', () => {
      activeTab = 'history';
      orderSuccess = false;
      renderTabs();
    });

    const tabContent = document.getElementById('tab-content');
    if (activeTab === 'cart') {
      renderCartTab(tabContent);
    } else {
      renderHistoryTab(tabContent);
    }
  }

  function renderCartTab(target) {
    if (orderSuccess) {
      target.innerHTML = `
        <div class="success-banner">
          Спасибо, ваш заказ успешно оформлен
        </div>
      `;
      return;
    }

    const cart = getCart();
    // Clean up stale selectedIds
    const validIds = new Set(cart.map((i) => i.id));
    selectedIds = new Set([...selectedIds].filter((id) => validIds.has(id)));

    if (cart.length === 0) {
      target.innerHTML = `
        <div class="empty-state-box">
          <p>Ознакомьтесь с новинками и хитами на главной или найдите нужное в каталоге</p>
          <a href="/catalog" data-link class="btn btn-primary">Перейти в каталог <span aria-hidden="true">→</span></a>
        </div>
      `;
      target.querySelector('[data-link]').addEventListener('click', (e) => {
        e.preventDefault();
        onNavigate('/catalog');
      });
      return;
    }

    const totalOrderPrice = cart.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    );
    const totalOrderCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    const allChecked = cart.length > 0 && selectedIds.size === cart.length;

    target.innerHTML = `
      <div class="cart-toolbar">
        <label class="checkbox-item">
          <input type="checkbox" id="select-all-cart" ${allChecked ? 'checked' : ''} />
          <span>Выбрать все (${cart.length})</span>
        </label>
        <button type="button" class="btn btn-danger btn-sm" id="delete-selected-btn" ${selectedIds.size === 0 ? 'disabled' : ''}>
          Удалить выбранные (${selectedIds.size})
        </button>
      </div>

      <div class="cart-list">
        ${cart
          .map(
            (item) => `
            <div class="cart-item-card">
              <input type="checkbox" class="cart-row-check" data-check-id="${item.id}" ${selectedIds.has(item.id) ? 'checked' : ''} />
              <img src="${item.image}" alt="${item.name}" class="cart-item-img" />
              <div>
                <div class="cart-item-title">${item.name}</div>
                <div class="cart-item-unit">${formatPrice(item.price)} / шт.</div>
              </div>
              <div class="qty-control">
                <button type="button" class="qty-btn" data-cart-dec="${item.id}">−</button>
                <span class="qty-val">${item.quantity}</span>
                <button type="button" class="qty-btn" data-cart-inc="${item.id}">+</button>
              </div>
              <div class="cart-item-total">${formatPrice(item.price * item.quantity)}</div>
              <button type="button" class="delete-icon-btn" data-cart-del="${item.id}" title="Удалить товар">&#10005;</button>
            </div>
          `,
          )
          .join('')}
      </div>

      <div class="cart-summary-bar">
        <span style="font-size: 16px; color: var(--text-secondary);">Товаров в корзине: <strong>${totalOrderCount} шт.</strong></span>
        <span style="font-size: 20px; font-weight: 700;">Итого: ${formatPrice(totalOrderPrice)}</span>
      </div>

      <section class="checkout-card">
        <h2>Оформление заказа</h2>
        <form id="checkout-form" novalidate>
          <div class="form-group">
            <label class="form-label" for="order-email">Почта (необязательно)</label>
            <input type="email" id="order-email" class="form-control" placeholder="example@mail.ru" value="${formDraft.email}" />
          </div>

          <div class="form-group">
            <label class="form-label" for="order-phone">Номер телефона *</label>
            <input type="tel" id="order-phone" class="form-control" placeholder="${shopPhone}" value="${formDraft.phone}" />
            <span class="error-text" id="order-phone-err" style="display:none;">Заполните обязательное поле</span>
          </div>

          <div class="form-group">
            <div class="form-label">Способ получения</div>
            <div class="radio-group">
              <label class="radio-item">
                <input type="radio" name="deliveryType" value="pickup" ${formDraft.deliveryType === 'pickup' ? 'checked' : ''} />
                <span>Самовывоз</span>
              </label>
              <label class="radio-item">
                <input type="radio" name="deliveryType" value="delivery" ${formDraft.deliveryType === 'delivery' ? 'checked' : ''} />
                <span>Доставка</span>
              </label>
            </div>
          </div>

          <div class="form-group" id="address-group" style="display: ${formDraft.deliveryType === 'delivery' ? 'block' : 'none'};">
            <label class="form-label" for="order-address">Адрес доставки *</label>
            <input type="text" id="order-address" class="form-control" placeholder="New York, авеню Вечного Wi-Fi, 66" value="${formDraft.address}" />
            <span class="error-text" id="order-address-err" style="display:none;">Заполните обязательное поле</span>
          </div>

          <div class="form-group">
            <label class="form-label" for="order-payment">Оплата</label>
            <select id="order-payment" class="form-control">
              <option value="По карте" ${formDraft.paymentMethod === 'По карте' ? 'selected' : ''}>По карте</option>
              <option value="Наличными" ${formDraft.paymentMethod === 'Наличными' ? 'selected' : ''}>Наличными</option>
            </select>
          </div>

          <div class="form-group">
            <label class="checkbox-item">
              <input type="checkbox" id="order-packaging" ${formDraft.needPackaging ? 'checked' : ''} />
              <span>Нужна ли упаковка</span>
            </label>
          </div>

          <button type="submit" class="btn btn-primary" style="margin-top: 6px;">Оформить заказ</button>
        </form>
      </section>
    `;

    // Bind checkboxes
    document
      .getElementById('select-all-cart')
      .addEventListener('change', (e) => {
        if (e.target.checked) {
          cart.forEach((i) => selectedIds.add(i.id));
        } else {
          selectedIds.clear();
        }
        renderCartTab(target);
      });

    target.querySelectorAll('[data-check-id]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const id = Number(cb.dataset.checkId);
        if (cb.checked) {
          selectedIds.add(id);
        } else {
          selectedIds.delete(id);
        }
        renderCartTab(target);
      });
    });

    // Mass delete with confirmation pop-up (p. 4.5.1)
    document
      .getElementById('delete-selected-btn')
      .addEventListener('click', () => {
        if (selectedIds.size === 0) {
          return;
        }
        showConfirmModal('Вы уверены, что хотите удалить?', () => {
          removeFromCart([...selectedIds]);
          selectedIds.clear();
          renderCartTab(target);
        });
      });

    // Single item delete with confirmation pop-up (p. 4.5.1)
    target.querySelectorAll('[data-cart-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.cartDel);
        showConfirmModal('Вы уверены, что хотите удалить?', () => {
          removeFromCart([id]);
          selectedIds.delete(id);
          renderCartTab(target);
        });
      });
    });

    // Quantity +/-
    target.querySelectorAll('[data-cart-inc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        updateCartQuantity(Number(btn.dataset.cartInc), 1);
        renderCartTab(target);
      });
    });

    target.querySelectorAll('[data-cart-dec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.cartDec);
        const item = getCart().find((i) => i.id === id);
        if (item && item.quantity === 1) {
          showConfirmModal('Вы уверены, что хотите удалить?', () => {
            removeFromCart([id]);
            selectedIds.delete(id);
            renderCartTab(target);
          });
        } else {
          updateCartQuantity(id, -1);
          renderCartTab(target);
        }
      });
    });

    // Sync draft inputs
    const emailInput = document.getElementById('order-email');
    const phoneInput = document.getElementById('order-phone');
    const phoneErr = document.getElementById('order-phone-err');
    const addressGroup = document.getElementById('address-group');
    const addressInput = document.getElementById('order-address');
    const addressErr = document.getElementById('order-address-err');
    const paymentSelect = document.getElementById('order-payment');
    const packagingCb = document.getElementById('order-packaging');

    emailInput.addEventListener('input', () => {
      formDraft.email = emailInput.value;
    });
    phoneInput.addEventListener('input', () => {
      formDraft.phone = phoneInput.value;
      phoneInput.classList.remove('invalid');
      phoneErr.style.display = 'none';
    });
    addressInput.addEventListener('input', () => {
      formDraft.address = addressInput.value;
      addressInput.classList.remove('invalid');
      addressErr.style.display = 'none';
    });
    paymentSelect.addEventListener('change', () => {
      formDraft.paymentMethod = paymentSelect.value;
    });
    packagingCb.addEventListener('change', () => {
      formDraft.needPackaging = packagingCb.checked;
    });

    target.querySelectorAll('input[name="deliveryType"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        formDraft.deliveryType = radio.value;
        addressGroup.style.display =
          radio.value === 'delivery' ? 'block' : 'none';
        if (radio.value === 'pickup') {
          addressInput.classList.remove('invalid');
          addressErr.style.display = 'none';
        }
      });
    });

    // Submit order (p. 4.5.1)
    document
      .getElementById('checkout-form')
      .addEventListener('submit', async (e) => {
        e.preventDefault();

        const phoneVal = phoneInput.value.trim();
        const addressVal = addressInput.value.trim();
        const isDelivery = formDraft.deliveryType === 'delivery';

        let valid = true;
        if (!phoneVal) {
          phoneInput.classList.add('invalid');
          phoneErr.style.display = 'block';
          valid = false;
        }
        if (isDelivery && !addressVal) {
          addressInput.classList.add('invalid');
          addressErr.style.display = 'block';
          valid = false;
        }
        if (!valid) {
          return;
        }

        const currentItems = getCart().map((it) => ({
          id: it.id,
          name: it.name,
          price: it.price,
          quantity: it.quantity,
        }));

        try {
          await apiCreateOrder({
            email: emailInput.value.trim(),
            phone: phoneVal,
            deliveryType: formDraft.deliveryType,
            address: isDelivery ? addressVal : '',
            paymentMethod: paymentSelect.value,
            needPackaging: packagingCb.checked,
            items: currentItems,
          });

          clearCart();
          selectedIds.clear();
          orderSuccess = true;
          renderCartTab(target);
        } catch (err) {
          showAlertModal('Ошибка оформления заказа', err.message);
        }
      });
  }

  /* ---- Orders History Tab (p. 4.5.2) ---- */
  async function renderHistoryTab(target) {
    target.innerHTML = `<p>Загрузка истории заказов...</p>`;
    try {
      const orders = await apiGetOrders();
      if (!orders || orders.length === 0) {
        target.innerHTML = `
          <div class="empty-state-box">
            <p>У вас пока нет оформленных заказов.</p>
          </div>
        `;
        return;
      }

      // p. 4.5.2: Non-clickable text rows with Order Number, Date, Item Count, Total Cost
      target.innerHTML = `
        <div class="orders-history-list">
          ${orders
            .map(
              (ord) => `
              <div class="order-history-row">
                <div><strong>Заказ №${ord.orderNumber}</strong></div>
                <div>Дата: ${ord.createdAt}</div>
                <div>Товаров: ${ord.totalCount} шт.</div>
                <div style="text-align: right;"><strong>${formatPrice(ord.totalPrice)}</strong></div>
              </div>
            `,
            )
            .join('')}
        </div>
      `;
    } catch (err) {
      target.innerHTML = `<div class="empty-state-box"><p>${err.message}</p></div>`;
    }
  }

  renderTabs();
}
