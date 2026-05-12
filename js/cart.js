/* IpêMercado, cart.js
 * Carrinho persistido em localStorage. Total, conversão BRL, render do drawer.
 */

const CART_KEY = 'ipemercado:cart';
const CART_USD_TO_BRL = 5.2;

const IpeCart = {
  read() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  write(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    this.refreshBadge();
    window.dispatchEvent(new CustomEvent('ipe:cart-changed', { detail: { items } }));
  },

  count() {
    return this.read().reduce((sum, item) => sum + (item.qty || 1), 0);
  },

  /* Total em USD (multiplique por CART_USD_TO_BRL para BRL). */
  totalUSD() {
    return this.read().reduce((sum, item) => sum + (item.price * (item.qty || 1)), 0);
  },

  totalBRL() {
    return this.totalUSD() * CART_USD_TO_BRL;
  },

  add(product, qty = 1) {
    const items = this.read();
    const existing = items.find((i) => i.id === product.id);
    if (existing) {
      existing.qty += qty;
    } else {
      items.push({
        id: product.id,
        title: product.title,
        price: product.price,
        image: product.image,
        category: product.category,
        qty,
      });
    }
    this.write(items);
  },

  setQty(id, qty) {
    const items = this.read();
    const item = items.find((i) => i.id === id);
    if (!item) return;
    item.qty = Math.max(1, Math.min(99, qty));
    this.write(items);
  },

  inc(id) {
    const item = this.read().find((i) => i.id === id);
    this.setQty(id, (item?.qty || 0) + 1);
  },

  dec(id) {
    const item = this.read().find((i) => i.id === id);
    if (!item) return;
    if (item.qty <= 1) {
      this.remove(id);
    } else {
      this.setQty(id, item.qty - 1);
    }
  },

  remove(id) {
    this.write(this.read().filter((i) => i.id !== id));
  },

  clear() {
    this.write([]);
  },

  refreshBadge() {
    const total = this.count();
    document.querySelectorAll('.cart-badge').forEach((badge) => {
      if (total > 0) {
        badge.textContent = total > 99 ? '99+' : String(total);
        badge.hidden = false;
      } else {
        badge.hidden = true;
      }
    });
  },

  /* Render do conteúdo de um drawer/página de carrinho. */
  renderInto(containerEl, { compact = false } = {}) {
    if (!containerEl) return;
    const items = this.read();
    if (items.length === 0) {
      containerEl.innerHTML = `
        <div class="cart-drawer-empty">
          <span class="t-mono-label">№ 00 / VAZIO</span>
          <h4>seu carrinho tá quietinho.</h4>
          <p>Que tal dar uma olhada nos achadinhos da home? Tem de tudo um pouco.</p>
          <a class="btn btn-yellow" href="catalogo.html">Ver catálogo</a>
        </div>
      `;
      return;
    }
    containerEl.innerHTML = items.map((item) => this.itemMarkup(item, compact)).join('');
  },

  itemMarkup(item, compact) {
    const subtotal = (item.price * item.qty * CART_USD_TO_BRL).toLocaleString('pt-BR', {
      style: 'currency', currency: 'BRL', minimumFractionDigits: 2,
    });
    return `
      <div class="cart-item" data-id="${item.id}">
        <div class="cart-item-img">
          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy" />
        </div>
        <div class="cart-item-info">
          <div class="cart-item-cat">${escapeHtml(IpeAPI.labelForCategory(item.category))}</div>
          <a class="cart-item-title" href="produto.html?id=${encodeURIComponent(item.id)}">${escapeHtml(item.title)}</a>
          <div class="qty" role="group" aria-label="Quantidade">
            <button type="button" data-action="qty-dec" data-id="${item.id}" aria-label="Diminuir">−</button>
            <span>${item.qty}</span>
            <button type="button" data-action="qty-inc" data-id="${item.id}" aria-label="Aumentar">+</button>
          </div>
        </div>
        <div class="cart-item-actions">
          <div class="cart-item-price">${subtotal}</div>
          <button type="button" class="cart-item-remove" data-action="cart-remove" data-id="${item.id}">Remover</button>
        </div>
      </div>
    `;
  },

  /* Wire dos cliques de qty/remove dentro de qualquer container. */
  wireContainer(containerEl, { onChange } = {}) {
    if (!containerEl) return;
    containerEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const id = Number(btn.dataset.id);
      const action = btn.dataset.action;
      if (action === 'qty-inc') this.inc(id);
      else if (action === 'qty-dec') this.dec(id);
      else if (action === 'cart-remove') this.remove(id);
      else return;
      if (typeof onChange === 'function') onChange();
    });
  },
};

window.IpeCart = IpeCart;

window.addEventListener('storage', (e) => {
  if (e.key === CART_KEY) IpeCart.refreshBadge();
});
