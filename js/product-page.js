/* IpêMercado, product-page.js
 * Página de detalhe do produto (PDP) com galeria, brand, estoque, desconto, reviews.
 */

const RECENT_KEY = 'ipemercado:recent';
const RECENT_MAX = 8;

const els = {
  pdp: document.getElementById('pdp'),
  pdpLoading: document.getElementById('pdpLoading'),
  pdpError: document.getElementById('pdpError'),
  bcCategory: document.getElementById('bcCategory'),
  bcTitle: document.getElementById('bcTitle'),
  alsoLikeSection: document.getElementById('alsoLikeSection'),
  alsoLikeGrid: document.getElementById('alsoLikeGrid'),
};

function getId() {
  const id = new URLSearchParams(location.search).get('id');
  return id ? Number(id) : null;
}

function pushRecent(productId) {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    const filtered = arr.filter((id) => id !== productId);
    filtered.unshift(productId);
    localStorage.setItem(RECENT_KEY, JSON.stringify(filtered.slice(0, RECENT_MAX)));
  } catch {}
}

function brl(usd) {
  return (usd * 5.2).toLocaleString('pt-BR', {
    style: 'currency', currency: 'BRL', minimumFractionDigits: 2,
  });
}

function injectJsonLd(p) {
  const old = document.getElementById('product-jsonld');
  if (old) old.remove();
  const schema = {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: p.title,
    image: [p.image, ...(p.images || [])],
    description: p.description,
    sku: p.sku || `IPE-${p.id}`,
    brand: p.brand ? { '@type': 'Brand', name: p.brand } : undefined,
    category: IpeAPI.labelForCategory(p.category),
    offers: {
      '@type': 'Offer',
      url: location.href,
      priceCurrency: 'BRL',
      price: (p.price * 5.2).toFixed(2),
      availability: (p.stock || 0) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
    aggregateRating: p.rating?.rate ? {
      '@type': 'AggregateRating',
      ratingValue: p.rating.rate.toFixed(1),
      reviewCount: p.rating.count || 1,
    } : undefined,
  };
  const tag = document.createElement('script');
  tag.id = 'product-jsonld';
  tag.type = 'application/ld+json';
  tag.textContent = JSON.stringify(schema);
  document.head.appendChild(tag);

  /* Atualiza OG meta tags com dados reais do produto */
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', `${p.title}, IpêMercado`);
  else {
    const m = document.createElement('meta');
    m.setAttribute('property', 'og:title');
    m.setAttribute('content', `${p.title}, IpêMercado`);
    document.head.appendChild(m);
  }
  const ogImage = document.querySelector('meta[property="og:image"]');
  if (ogImage) ogImage.setAttribute('content', p.image);
  else {
    const m = document.createElement('meta');
    m.setAttribute('property', 'og:image');
    m.setAttribute('content', p.image);
    document.head.appendChild(m);
  }
}

/* Computa distribuição estilizada de reviews 5★/4★/3★/2★/1★
 * Usa a média real + count fictício pra criar histograma plausível. */
function reviewsDistribution(rate, count) {
  if (!count || count < 1) return null;
  const dist = [0, 0, 0, 0, 0]; /* indices 0..4 = 1★..5★ */
  /* Distribuição gaussiana sintética em torno do rating */
  for (let i = 0; i < count; i++) {
    /* Pequena variação em torno do rate */
    const noise = (Math.sin(i * 12.9898) + 1) / 2 - 0.5; /* deterministic noise -0.5..0.5 */
    const v = Math.max(1, Math.min(5, Math.round(rate + noise * 1.4)));
    dist[v - 1]++;
  }
  return dist;
}

function renderProduct(p) {
  document.title = `${p.title.slice(0, 50)}, IpêMercado`;

  const cat = IpeAPI.labelForCategory(p.category);
  const price = brl(p.price);
  const installmentValue = ((p.price * 5.2) / 12).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 });
  const freeShip = p.price * 5.2 > 79;
  const rate = p.rating?.rate ?? 0;
  const count = p.rating?.count ?? 0;
  const stars = '★'.repeat(Math.round(rate)) + '☆'.repeat(Math.max(0, 5 - Math.round(rate)));
  const isFav = IpeFavorites.has(p.id);

  const hasDiscount = p.discountPercentage >= 5;
  const discountInt = Math.round(p.discountPercentage || 0);
  const oldPrice = hasDiscount ? brl(originalPrice(p.price, p.discountPercentage)) : '';

  const stock = p.stock || 0;
  const outOfStock = stock === 0;
  const lowStock = stock > 0 && stock < 8;

  const images = (p.images && p.images.length) ? p.images : [p.image];

  els.bcCategory.textContent = cat;
  els.bcCategory.href = `index.html?cat=${encodeURIComponent(p.category)}#produtos`;
  els.bcTitle.textContent = p.title.length > 60 ? p.title.slice(0, 57) + '…' : p.title;

  els.pdp.removeAttribute('aria-busy');
  els.pdp.innerHTML = `
    <section class="pdp-gallery-wrap">
      <div class="pdp-gallery" id="pdpGallery">
        <span class="pdp-gallery-num">№ ${String(p.id).padStart(3, '0')}</span>
        <div class="pdp-gallery-tags">
          ${hasDiscount ? `<span class="tag tag-pink">-${discountInt}% off</span>` : ''}
          ${freeShip ? '<span class="tag tag-yellow">Frete grátis</span>' : ''}
          ${rate >= 4.5 ? '<span class="tag tag-ink">Top avaliado</span>' : ''}
          ${outOfStock ? '<span class="tag" style="background:var(--accent-red);color:white;border-color:var(--accent-red)">Esgotado</span>' : ''}
        </div>
        <img id="pdpMainImg" src="${escapeHtml(images[0])}" alt="${escapeHtml(p.title)}" />
      </div>

      ${images.length > 1 ? `
        <div class="pdp-thumbs" role="tablist" aria-label="Imagens do produto">
          ${images.map((img, i) => `
            <button type="button" class="pdp-thumb ${i === 0 ? 'is-active' : ''}" data-idx="${i}" role="tab" aria-selected="${i === 0}" aria-label="Imagem ${i + 1}">
              <img src="${escapeHtml(img)}" alt="" loading="lazy" />
            </button>
          `).join('')}
        </div>
      ` : ''}
    </section>

    <section class="pdp-info">
      <div class="pdp-cat">
        ${p.brand ? `<span class="pdp-brand">${escapeHtml(p.brand)}</span><span class="pdp-cat-sep">·</span>` : ''}
        <span>${escapeHtml(cat)}</span>
      </div>
      <h1 class="pdp-title">${escapeHtml(p.title)}</h1>

      <div class="pdp-rating">
        <span class="stars">${stars}</span>
        <span class="pdp-rating-num">${rate.toFixed(1)}</span>
        <span>· ${count} ${count === 1 ? 'avaliação' : 'avaliações'}</span>
      </div>

      <div class="pdp-price-block">
        <div class="pdp-price">
          ${hasDiscount ? `<span class="pdp-price-old">${oldPrice}</span>` : ''}
          <strong>${price}</strong>
          ${hasDiscount ? `<span class="pdp-price-discount">-${discountInt}%</span>` : ''}
        </div>
        <div class="pdp-installments">
          ou <strong>12x ${installmentValue}</strong> sem juros
        </div>
        ${freeShip ? '<div class="pdp-shipping">Frete grátis pra todo o Brasil</div>' : ''}
      </div>

      <div class="pdp-stock-row">
        ${outOfStock
          ? '<span class="pdp-stock-flag pdp-stock-out">Produto esgotado no momento</span>'
          : lowStock
            ? `<span class="pdp-stock-flag pdp-stock-low">Últimas ${stock} unidades em estoque!</span>`
            : `<span class="pdp-stock-flag pdp-stock-ok">Em estoque · ${stock} unidades</span>`
        }
      </div>

      <div class="pdp-qty-row">
        <span class="t-mono-label">QUANTIDADE</span>
        <div class="qty" id="pdpQty">
          <button type="button" id="qtyDec" aria-label="Diminuir" ${outOfStock ? 'disabled' : ''}>−</button>
          <span id="qtyVal">1</span>
          <button type="button" id="qtyInc" aria-label="Aumentar" ${outOfStock ? 'disabled' : ''}>+</button>
        </div>
      </div>

      <div class="pdp-actions">
        <button class="btn btn-yellow btn-lg" id="btnAddToCart" ${outOfStock ? 'disabled' : ''}>
          ${outOfStock ? 'Esgotado' : 'Pôr no carrinho'}
        </button>
        <button class="btn btn-ink btn-lg" id="btnBuyNow" ${outOfStock ? 'disabled' : ''}>Comprar agora</button>
        <button class="pdp-fav-btn ${isFav ? 'is-active' : ''}" id="btnFav" aria-label="${isFav ? 'Remover dos favoritos' : 'Salvar nos favoritos'}" aria-pressed="${isFav}">
          <svg viewBox="0 0 24 24" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
        </button>
      </div>

      <div class="pdp-description">
        <h4>Descrição</h4>
        <p id="pdpDescription">${escapeHtml(p.description)}</p>
        <div class="pdp-translate-flag" id="pdpTranslateFlag" hidden>
          <span class="pdp-translate-spinner" aria-hidden="true"></span>
          <span class="pdp-translate-text">traduzindo do inglês…</span>
        </div>
        ${p.tags && p.tags.length ? `
          <div class="pdp-tags">
            ${p.tags.slice(0, 5).map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}
          </div>
        ` : ''}
      </div>

      <div class="pdp-trust">
        <div class="pdp-trust-cell">
          <span class="t-mono-label-sharp">ENTREGA</span>
          <strong>${escapeHtml(p.shippingInformation || '2–5 dias úteis')}</strong>
        </div>
        <div class="pdp-trust-cell">
          <span class="t-mono-label-sharp">DEVOLUÇÃO</span>
          <strong>${escapeHtml(p.returnPolicy || '30 dias grátis')}</strong>
        </div>
        <div class="pdp-trust-cell">
          <span class="t-mono-label-sharp">GARANTIA</span>
          <strong>${escapeHtml(p.warranty || '3 meses')}</strong>
        </div>
      </div>

      ${p.reviews && p.reviews.length ? `
        <section class="pdp-reviews">
          <h4>O que tão dizendo</h4>

          <!-- Resumo + histograma -->
          <div class="pdp-reviews-summary">
            <div class="pdp-reviews-score">
              <strong>${rate.toFixed(1)}</strong>
              <span class="stars">${stars}</span>
              <span class="pdp-reviews-total">${count} ${count === 1 ? 'avaliação' : 'avaliações'}</span>
            </div>
            <div class="pdp-reviews-histogram">
              ${(() => {
                const dist = reviewsDistribution(rate, Math.max(count, 20));
                if (!dist) return '';
                const max = Math.max(...dist);
                return [5,4,3,2,1].map((star) => {
                  const c = dist[star - 1];
                  const pct = max > 0 ? (c / max) * 100 : 0;
                  return `
                    <div class="pdp-reviews-bar">
                      <span class="pdp-reviews-bar-label">${star}★</span>
                      <div class="pdp-reviews-bar-track">
                        <div class="pdp-reviews-bar-fill" style="width:${pct}%"></div>
                      </div>
                      <span class="pdp-reviews-bar-count">${c}</span>
                    </div>
                  `;
                }).join('');
              })()}
            </div>
          </div>

          <div class="pdp-reviews-list">
            ${p.reviews.slice(0, 3).map((r) => {
              const rstars = '★'.repeat(Math.round(r.rating)) + '☆'.repeat(Math.max(0, 5 - Math.round(r.rating)));
              const date = r.date ? new Date(r.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
              return `
                <div class="pdp-review">
                  <div class="pdp-review-head">
                    <span class="pdp-review-stars">${rstars}</span>
                    <span class="pdp-review-name">${escapeHtml(r.reviewerName || 'Anônimo')}</span>
                    ${date ? `<span class="pdp-review-date">${date}</span>` : ''}
                  </div>
                  <p>${escapeHtml(r.comment || '')}</p>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      ` : ''}
    </section>
  `;

  wirePdp(p, images);
}

function wirePdp(product, images) {
  let qty = 1;
  const qtyVal = document.getElementById('qtyVal');
  const qtyDec = document.getElementById('qtyDec');
  const qtyInc = document.getElementById('qtyInc');
  const maxQty = Math.max(1, Math.min(99, product.stock || 99));

  qtyDec.addEventListener('click', () => { qty = Math.max(1, qty - 1); qtyVal.textContent = qty; });
  qtyInc.addEventListener('click', () => { qty = Math.min(maxQty, qty + 1); qtyVal.textContent = qty; });

  /* Galeria, troca a imagem principal ao clicar no thumb */
  const mainImg = document.getElementById('pdpMainImg');
  document.querySelectorAll('.pdp-thumb').forEach((thumb) => {
    thumb.addEventListener('click', () => {
      const idx = Number(thumb.dataset.idx);
      mainImg.src = images[idx];
      document.querySelectorAll('.pdp-thumb').forEach((t) => {
        t.classList.toggle('is-active', t === thumb);
        t.setAttribute('aria-selected', t === thumb ? 'true' : 'false');
      });
    });
  });

  document.getElementById('btnAddToCart').addEventListener('click', () => {
    IpeAuth.requireLogin(
      () => {
        IpeCart.add(product, qty);
        IpeUI.toast({
          title: 'Adicionado ao carrinho',
          msg: `${qty} ${qty === 1 ? 'unidade' : 'unidades'} de "${product.title.slice(0, 40)}${product.title.length > 40 ? '…' : ''}"`,
          action: { label: 'Ver carrinho', onClick: () => location.href = 'carrinho.html' },
          timeout: 3500,
        });
      },
      { type: 'add-to-cart', productId: product.id, qty },
    );
  });

  document.getElementById('btnBuyNow').addEventListener('click', () => {
    IpeAuth.requireLogin(
      () => {
        IpeCart.add(product, qty);
        location.href = 'carrinho.html';
      },
      { type: 'buy-now', productId: product.id, qty },
    );
  });

  document.getElementById('btnFav').addEventListener('click', (e) => {
    const btn = e.currentTarget;
    const isNowFav = IpeFavorites.toggle(product.id);
    btn.classList.toggle('is-active', isNowFav);
    btn.setAttribute('aria-pressed', String(isNowFav));
    btn.setAttribute('aria-label', isNowFav ? 'Remover dos favoritos' : 'Salvar nos favoritos');
    btn.querySelector('svg').setAttribute('fill', isNowFav ? 'currentColor' : 'none');
    IpeUI.toast({ title: isNowFav ? 'Salvo nos favoritos' : 'Removido dos favoritos', timeout: 1800 });
  });
}

/* Traduz a descrição em background. Renderização inicial é em inglês,
 * depois substitui pelo texto em PT-BR. Cache em localStorage faz a
 * segunda visita ser instantânea. */
async function translateDescription(originalText) {
  const flag = document.getElementById('pdpTranslateFlag');
  const descEl = document.getElementById('pdpDescription');
  if (!flag || !descEl) return;

  /* Mostra spinner enquanto carrega */
  flag.hidden = false;

  try {
    const { text, translated } = await IpeAPI.translate(originalText);
    if (translated && text !== originalText) {
      descEl.textContent = text;
      flag.querySelector('.pdp-translate-text').textContent = '↻ traduzido automaticamente do inglês';
      flag.classList.add('is-done');
      flag.querySelector('.pdp-translate-spinner').remove();
    } else {
      flag.hidden = true;
    }
  } catch {
    flag.hidden = true;
  }
}

function loadAlsoLike(currentProduct, allProducts) {
  const same = allProducts
    .filter((p) => p.category === currentProduct.category && p.id !== currentProduct.id)
    .sort((a, b) => (b.rating?.rate ?? 0) - (a.rating?.rate ?? 0))
    .slice(0, 4);
  if (same.length === 0) return;
  els.alsoLikeSection.hidden = false;
  IpeRender.productGrid(same, els.alsoLikeGrid);

  els.alsoLikeGrid.addEventListener('click', (e) => {
    const fav = e.target.closest('[data-action="toggle-fav"]');
    if (fav) {
      e.preventDefault();
      const id = Number(fav.dataset.id);
      const isNowFav = IpeFavorites.toggle(id);
      IpeRender.refreshFavButton(id);
      IpeUI.toast({ title: isNowFav ? 'Salvo nos favoritos' : 'Removido dos favoritos', timeout: 1800 });
      return;
    }
    const cta = e.target.closest('[data-action="add-to-cart"]');
    if (cta && !cta.disabled) {
      e.preventDefault();
      const id = Number(cta.dataset.id);
      const product = allProducts.find((p) => p.id === id);
      if (!product) return;
      IpeAuth.requireLogin(
        () => {
          IpeCart.add(product);
          IpeUI.toast({
            title: 'Adicionado ao carrinho',
            msg: product.title.slice(0, 50) + (product.title.length > 50 ? '…' : ''),
            action: { label: 'Ver carrinho', onClick: () => location.href = 'carrinho.html' },
            timeout: 3000,
          });
        },
        { type: 'add-to-cart', productId: id },
      );
    }
  });
}

async function init() {
  IpeCart.refreshBadge();
  const id = getId();
  if (!id) {
    els.pdpLoading.hidden = true;
    els.pdpError.hidden = false;
    return;
  }
  try {
    const [product, all] = await Promise.all([
      IpeAPI.getProduct(id),
      IpeAPI.getProducts(),
    ]);
    if (!product || !product.id) throw new Error('Produto não encontrado');
    pushRecent(product.id);
    renderProduct(product);
    injectJsonLd(product);
    loadAlsoLike(product, all);
    translateDescription(product.description);
  } catch (err) {
    console.error('[Ipê] Falha PDP:', err);
    els.pdpLoading.hidden = true;
    els.pdpError.hidden = false;
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
