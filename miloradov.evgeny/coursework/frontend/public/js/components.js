import {shopAddress, shopPhone, shopPhoneHref} from './contacts.js';
import {
  isAuthenticated,
  getCartTotalCount,
  getProductCartQuantity,
  addToCart,
  updateCartQuantity,
  formatPrice,
} from './state.js';

export function renderHeader(currentPath, onNavigate, onLogoutClick) {
  const header = document.getElementById('app-header');
  const loggedIn = isAuthenticated();
  const totalCount = getCartTotalCount();

  header.innerHTML = `
    <div class="container header-inner">
      <div class="header-left">
        <a href="/" data-link class="brand-link" title="На главную">
          <img src="/assets/icons/mobile.svg" alt="" class="brand-logo" />
          <span>Gadget <b>Hub</b></span>
        </a>
        <nav>
          <a href="/catalog" data-link class="nav-link ${currentPath === '/catalog' ? 'active' : ''}">
            <img class="nav-icon" src="/assets/icons/catalog.svg" alt="" />
            <span>Каталог</span>
          </a>
        </nav>
      </div>

      <div class="header-right">
        ${
          loggedIn
            ? `
              <a href="/cart" data-link class="nav-link ${currentPath === '/cart' ? 'active' : ''}">
                <img class="nav-icon" src="/assets/icons/card.svg" alt="" />
                <span>Корзина</span>
                ${totalCount > 0 ? `<span class="cart-badge">${totalCount}</span>` : ''}
              </a>
              <button type="button" id="header-logout-btn" class="btn btn-outline">Выйти</button>
            `
            : `
              <a href="/login" data-link class="btn btn-primary ${currentPath === '/login' ? 'active' : ''}">
                <img class="nav-icon" src="/assets/icons/profile.svg" alt="" />
                <span>Войти</span>
              </a>
            `
        }
      </div>
    </div>
  `;

  header.querySelectorAll('[data-link]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      onNavigate(el.getAttribute('href'));
    });
  });

  const logoutBtn = document.getElementById('header-logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', onLogoutClick);
  }
}

export function renderFooter(onNavigate) {
  const footer = document.getElementById('app-footer');
  footer.innerHTML = `
    <div class="container footer-inner">
      <div class="footer-col">
        <a href="/" data-link class="brand-link" style="margin-bottom: 8px;">
          <img src="/assets/icons/mobile.svg" alt="" class="brand-logo" />
          <span>Gadget <b>Hub</b></span>
        </a>
        <p>Интернет-магазин современной электроники и гаджетов.</p>
        <p>© 2026 Gadget Hub. Все права защищены.</p>
      </div>

      <div class="footer-col">
        <h4>Контакты</h4>
        <a href="${shopPhoneHref}">${shopPhone}</a>
        <p>${shopAddress}</p>
      </div>

      <div class="footer-col">
        <h4>Мы в соцсетях</h4>
        <div class="social-links">
          <a href="https://vk.com" target="_blank" rel="noopener" class="social-pill" aria-label="ВКонтакте" title="ВКонтакте"><img src="/assets/icons/social/vk.png" alt="" /></a>
          <a href="https://t.me" target="_blank" rel="noopener" class="social-pill" aria-label="Telegram" title="Telegram"><img src="/assets/icons/social/telegram.png" alt="" /></a>
          <a href="https://www.whatsapp.com" target="_blank" rel="noopener" class="social-pill" aria-label="WhatsApp" title="WhatsApp"><img src="/assets/icons/social/whatsapp.png" alt="" /></a>
        </div>
      </div>
    </div>
  `;

  footer.querySelectorAll('[data-link]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      onNavigate(el.getAttribute('href'));
    });
  });
}

let activeEscHandler = null;

export function closeModal() {
  const root = document.getElementById('modal-root');
  root.innerHTML = '';
  if (activeEscHandler) {
    document.removeEventListener('keydown', activeEscHandler);
    activeEscHandler = null;
  }
}

function mountModal(innerHtml, isSmall = false) {
  closeModal();
  const root = document.getElementById('modal-root');
  root.innerHTML = `
    <div class="modal-backdrop" id="modal-backdrop">
      <div class="modal-window ${isSmall ? 'modal-sm' : ''}" role="dialog" aria-modal="true">
        <button type="button" class="modal-close" id="modal-close-btn" aria-label="Закрыть">&times;</button>
        ${innerHtml}
      </div>
    </div>
  `;

  document
    .getElementById('modal-close-btn')
    .addEventListener('click', closeModal);
  document.getElementById('modal-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') {
      closeModal();
    }
  });

  activeEscHandler = (e) => {
    if (e.key === 'Escape') {
      closeModal();
    }
  };
  document.addEventListener('keydown', activeEscHandler);
}

export function showAlertModal(title, message) {
  mountModal(
    `
      <h3 style="margin: 0 0 12px; font-size: 18px;">${title}</h3>
      <p style="margin: 0; font-size: 15px; color: var(--text-secondary);">${message}</p>
      <div class="modal-actions">
        <button type="button" class="btn btn-primary" id="modal-ok-btn">Понятно</button>
      </div>
    `,
    true,
  );
  document.getElementById('modal-ok-btn').addEventListener('click', closeModal);
}

export function showConfirmModal(question, onConfirm) {
  mountModal(
    `
      <h3 style="margin: 0 0 12px; font-size: 18px;">Подтверждение</h3>
      <p style="margin: 0; font-size: 15px; color: var(--text-secondary);">${question}</p>
      <div class="modal-actions">
        <button type="button" class="btn btn-outline" id="modal-cancel-btn">Отмена</button>
        <button type="button" class="btn btn-danger" id="modal-confirm-btn">Удалить</button>
      </div>
    `,
    true,
  );
  document
    .getElementById('modal-cancel-btn')
    .addEventListener('click', closeModal);
  document.getElementById('modal-confirm-btn').addEventListener('click', () => {
    closeModal();
    onConfirm();
  });
}

export function showProductModal(product, onCartChanged) {
  const renderBody = () => {
    const qty = getProductCartQuantity(product.id);
    const badges = [];
    if (product.isNew) {
      badges.push('<span class="badge badge-new">Новинка</span>');
    }
    if (product.isHit) {
      badges.push('<span class="badge badge-hit">Хит</span>');
    }

    const specsRows = Object.entries(product.specs || {})
      .map(([k, v]) => `<tr><td>${k}</td><td><strong>${v}</strong></td></tr>`)
      .join('');

    mountModal(`
      <div class="product-modal-grid">
        <div>
          <div class="product-modal-img">
            <img src="${product.image}" alt="${product.name}" />
          </div>
          ${badges.length ? `<div style="display:flex; gap:6px; margin-top:12px;">${badges.join('')}</div>` : ''}
        </div>
        <div>
          <h2 style="margin: 0 28px 8px 0; font-size: 20px; overflow-wrap: break-word;">${product.name}</h2>
          <div class="product-rating" style="margin-bottom: 12px;">
            <span class="star-icon">★</span>
            <strong>${product.rating.toFixed(1)}</strong>
            <span>/ 5.0</span>
          </div>
          <p style="margin: 0 0 14px; font-size: 14px; color: var(--text-secondary);">${product.description}</p>
          <table class="specs-table">
            <tbody>${specsRows}</tbody>
          </table>
          <div style="display:flex; align-items:center; justify-content:space-between; gap:16px; padding-top:12px; border-top:1px solid var(--border-color);">
            <div style="font-size: 22px; font-weight: 700;">${formatPrice(product.price)}</div>
            <div style="display:flex; align-items:center; gap:12px;">
              ${
                qty > 0
                  ? `
                    <span style="font-size:13px; color:var(--text-secondary);">В корзине: <strong>${qty} шт.</strong></span>
                    <div class="qty-control">
                      <button type="button" class="qty-btn" id="modal-qty-dec">−</button>
                      <span class="qty-val">${qty}</span>
                      <button type="button" class="qty-btn" id="modal-qty-inc">+</button>
                    </div>
                  `
                  : `<button type="button" class="btn btn-primary" id="modal-add-cart">Добавить в корзину</button>`
              }
            </div>
          </div>
        </div>
      </div>
    `);

    const addBtn = document.getElementById('modal-add-cart');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        addToCart(product);
        if (onCartChanged) {
          onCartChanged();
        }
        renderBody();
      });
    }

    const decBtn = document.getElementById('modal-qty-dec');
    if (decBtn) {
      decBtn.addEventListener('click', () => {
        updateCartQuantity(product.id, -1);
        if (onCartChanged) {
          onCartChanged();
        }
        renderBody();
      });
    }

    const incBtn = document.getElementById('modal-qty-inc');
    if (incBtn) {
      incBtn.addEventListener('click', () => {
        updateCartQuantity(product.id, 1);
        if (onCartChanged) {
          onCartChanged();
        }
        renderBody();
      });
    }
  };

  renderBody();
}
