/* IpêMercado, render.js
 * Renderização de cards de produto, skeletons, filtros de categoria, recém-vistos.
 */

const USD_TO_BRL = 5.2;

function formatBRL(usd) {
  const brl = usd * USD_TO_BRL;
  return brl.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
  });
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function paddedNumber(n) { return String(n).padStart(2, '0'); }

function ratingStars(rate) {
  const full = Math.round(rate);
  return '★'.repeat(full) + '☆'.repeat(Math.max(0, 5 - full));
}

/* "Pre-discount" price: como DummyJSON entrega o preço já descontado, calculamos o "de" */
function originalPrice(price, discountPercentage) {
  if (!discountPercentage || discountPercentage <= 0) return price;
  return price / (1 - discountPercentage / 100);
}

const HEART_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
const HEART_SVG_FILLED = '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="square"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';

const IpeRender = {
  productGrid(products, gridEl, opts = {}) {
    if (!gridEl) return;
    gridEl.removeAttribute('aria-busy');
    gridEl.innerHTML = products.map((p, i) => this.productCard(p, i + 1, opts)).join('');
  },

  productCard(p, index, { showNumber = true } = {}) {
    const price = formatBRL(p.price);
    const cat = IpeAPI.labelForCategory(p.category);
    const rate = p.rating?.rate ?? 0;
    const count = p.rating?.count ?? 0;
    const num = paddedNumber(index);
    const freeShip = p.price * USD_TO_BRL > 79;
    const isFav = window.IpeFavorites ? IpeFavorites.has(p.id) : false;
    const href = `produto.html?id=${encodeURIComponent(p.id)}`;

    const hasDiscount = p.discountPercentage >= 5;
    const discountInt = Math.round(p.discountPercentage || 0);
    const oldPrice = hasDiscount ? formatBRL(originalPrice(p.price, p.discountPercentage)) : '';

    const lowStock = p.stock > 0 && p.stock < 8;
    const outOfStock = p.stock === 0;

    return `
      <article class="prod" data-id="${p.id}" data-category="${escapeHtml(p.category)}">
        <a class="prod-link" href="${href}" aria-label="${escapeHtml(p.title)}">
          <div class="prod-img">
            ${hasDiscount ? `<span class="tag tag-pink prod-tag prod-tag-discount">-${discountInt}%</span>` : ''}
            ${freeShip && !hasDiscount ? '<span class="tag tag-yellow prod-tag">Frete grátis</span>' : ''}
            ${showNumber ? `<span class="prod-num">№ ${num}</span>` : ''}
            ${outOfStock ? '<span class="prod-stock-flag">esgotado</span>' : ''}
            <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" loading="lazy" />
          </div>
          <div class="prod-info">
            <div class="prod-cat">
              ${p.brand ? `<span class="prod-brand">${escapeHtml(p.brand)}</span> · ` : ''}${escapeHtml(cat)}
            </div>
            <h3 class="prod-title">${escapeHtml(p.title)}</h3>
            <div class="prod-rating">
              <span class="star">${ratingStars(rate)}</span>
              <span>${rate.toFixed(1)}${count ? ` · ${count}` : ''}</span>
              ${lowStock ? `<span class="prod-stock-warning">últimas ${p.stock}!</span>` : ''}
            </div>
            <div class="prod-price">
              <div class="prod-price-main">
                ${hasDiscount ? `<small class="prod-price-old">${oldPrice}</small>` : ''}
                <strong>${price}</strong>
              </div>
              ${freeShip ? '<small class="prod-shipping-badge">Frete grátis</small>' : ''}
            </div>
          </div>
        </a>
        <button
          class="prod-fav ${isFav ? 'is-active' : ''}"
          data-action="toggle-fav"
          data-id="${p.id}"
          aria-label="${isFav ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}"
          aria-pressed="${isFav}"
          title="${isFav ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}"
        >${isFav ? HEART_SVG_FILLED : HEART_SVG}</button>
        <button class="prod-cta" data-action="add-to-cart" data-id="${p.id}" ${outOfStock ? 'disabled' : ''}>
          ${outOfStock ? 'Esgotado' : 'Pôr no carrinho'}
        </button>
      </article>
    `;
  },

  productCardCompact(p) {
    const price = formatBRL(p.price);
    const href = `produto.html?id=${encodeURIComponent(p.id)}`;
    return `
      <a class="prod-mini" href="${href}" data-id="${p.id}">
        <div class="prod-mini-img">
          <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" loading="lazy" />
        </div>
        <div class="prod-mini-info">
          <div class="prod-mini-cat">${escapeHtml(IpeAPI.labelForCategory(p.category))}</div>
          <div class="prod-mini-title">${escapeHtml(p.title)}</div>
          <div class="prod-mini-price">${price}</div>
        </div>
      </a>
    `;
  },

  miniRow(products, container) {
    if (!container) return;
    container.innerHTML = products.map((p) => this.productCardCompact(p)).join('');
  },

  skeletonGrid(gridEl, count = 8) {
    if (!gridEl) return;
    gridEl.setAttribute('aria-busy', 'true');
    const card = `
      <article class="prod skeleton" aria-hidden="true">
        <div class="prod-link">
          <div class="prod-img"></div>
          <div class="prod-info">
            <div class="prod-cat">&nbsp;</div>
            <h3 class="prod-title">&nbsp;<br>&nbsp;</h3>
            <div class="prod-price"><strong>&nbsp;</strong></div>
          </div>
        </div>
      </article>
    `;
    gridEl.innerHTML = card.repeat(count);
  },

  categoryFilters(categories, container, activeCat) {
    if (!container) return;
    const all = `
      <button type="button" class="cat-pill ${!activeCat ? 'is-active' : ''}" data-cat="">
        Tudo
      </button>
    `;
    const pills = categories.map((c) => `
      <button type="button" class="cat-pill ${activeCat === c ? 'is-active' : ''}" data-cat="${escapeHtml(c)}">
        ${escapeHtml(IpeAPI.labelForCategory(c))}
      </button>
    `).join('');
    container.innerHTML = all + pills;
  },

  resultsMeta(metaEl, { total, query, category }) {
    if (!metaEl) return;
    const parts = [`<strong>${total}</strong> ${total === 1 ? 'produto' : 'produtos'}`];
    if (query) parts.push(`busca: <strong>“${escapeHtml(query)}”</strong>`);
    if (category) parts.push(`em <strong>${escapeHtml(IpeAPI.labelForCategory(category))}</strong>`);
    metaEl.innerHTML = parts.join(' · ');
  },

  refreshFavButton(productId) {
    const btns = document.querySelectorAll(`[data-action="toggle-fav"][data-id="${productId}"]`);
    const isFav = IpeFavorites.has(productId);
    btns.forEach((btn) => {
      btn.classList.toggle('is-active', isFav);
      btn.setAttribute('aria-pressed', String(isFav));
      btn.setAttribute('aria-label', isFav ? 'Remover dos favoritos' : 'Adicionar aos favoritos');
      btn.title = isFav ? 'Remover dos favoritos' : 'Adicionar aos favoritos';
      btn.innerHTML = isFav ? HEART_SVG_FILLED : HEART_SVG;
    });
  },
};

window.IpeRender = IpeRender;
window.formatBRL = formatBRL;
window.escapeHtml = escapeHtml;
window.originalPrice = originalPrice;
