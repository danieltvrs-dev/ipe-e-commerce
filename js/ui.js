/* IpêMercado, ui.js
 * Helpers compartilhados de UI: toasts, drawers, scroll-lock, fechar com ESC.
 */

const IpeUI = {
  /* === TOAST === */
  toast({ title = '', msg = '', action = null, type = 'default', timeout = 3500 } = {}) {
    let region = document.getElementById('toastRegion');
    if (!region) {
      region = document.createElement('div');
      region.id = 'toastRegion';
      region.className = 'toast-region';
      region.setAttribute('aria-live', 'polite');
      region.setAttribute('aria-atomic', 'true');
      document.body.appendChild(region);
    }

    const el = document.createElement('div');
    el.className = `toast ${type !== 'default' ? `toast-${type}` : ''}`;
    const ICONS = { error: '!', success: '✓', info: 'i', warning: '!', default: '✓' };
    const icon = ICONS[type] || '✓';
    el.innerHTML = `
      <span class="toast-icon" aria-hidden="true">${icon}</span>
      <div class="toast-body">
        ${title ? `<div class="toast-title">${escapeHtml(title)}</div>` : ''}
        ${msg ? `<div class="toast-msg">${escapeHtml(msg)}</div>` : ''}
      </div>
      ${action ? `<button class="toast-action" type="button">${escapeHtml(action.label)}</button>` : ''}
    `;
    region.appendChild(el);

    const remove = () => {
      el.classList.add('is-leaving');
      setTimeout(() => el.remove(), 240);
    };

    if (action && typeof action.onClick === 'function') {
      el.querySelector('.toast-action').addEventListener('click', () => {
        action.onClick();
        remove();
      });
    }

    setTimeout(remove, timeout);
    return el;
  },

  /* === DRAWER === */
  openDrawer(drawerEl, scrimEl) {
    if (!drawerEl) return;
    drawerEl.classList.add('is-open');
    drawerEl.setAttribute('aria-hidden', 'false');
    if (scrimEl) scrimEl.classList.add('is-open');
    document.body.classList.add('is-locked');
  },

  closeDrawer(drawerEl, scrimEl) {
    if (!drawerEl) return;
    drawerEl.classList.remove('is-open');
    drawerEl.setAttribute('aria-hidden', 'true');
    if (scrimEl) scrimEl.classList.remove('is-open');
    /* Só desbloqueia o body se nenhum outro drawer estiver aberto */
    const anyOpen = document.querySelector('.menu-drawer.is-open, .cart-drawer.is-open');
    if (!anyOpen) document.body.classList.remove('is-locked');
  },

  closeAllDrawers() {
    const scrim = document.getElementById('scrim');
    document.querySelectorAll('.is-open').forEach((el) => {
      if (el.classList.contains('menu-drawer') || el.classList.contains('cart-drawer')) {
        el.classList.remove('is-open');
        el.setAttribute('aria-hidden', 'true');
      }
    });
    if (scrim) scrim.classList.remove('is-open');
    document.body.classList.remove('is-locked');
  },

  /* Inicializa fechamento via ESC e clique no scrim. */
  initGlobalCloses() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.closeAllDrawers();
    });
    const scrim = document.getElementById('scrim');
    if (scrim) {
      scrim.addEventListener('click', () => this.closeAllDrawers());
    }
  },
};

window.IpeUI = IpeUI;
