/* IpêMercado, main.js (home)
 * Home: hero curado + 12 produtos top-rated + CTA pro catálogo.
 * Busca redireciona pro catálogo. Filtros/sort moraram pro catálogo.
 */

const HOME_LIMIT = 12;
const RECENT_KEY = 'ipemercado:recent';

const state = {
  allProducts: [],
};

const els = {};

function $(id) { return document.getElementById(id); }

function bindEls() {
  els.nav = $('mainNav');
  els.grid = $('productGrid');
  els.error = $('stateError');

  els.searchForm = $('searchForm');
  els.searchInput = $('searchInput');
  els.searchClear = $('searchClear');
  els.searchSuggest = $('searchSuggest');
  els.searchDropdown = $('searchDropdown');
  els.navSearchForm = $('navSearchForm');
  els.navSearchInput = $('navSearchInput');

  els.metaProducts = $('metaProducts');
  els.retry = $('retryFetch');

  els.btnMenu = $('btnMenu');
  els.btnMenuClose = $('btnMenuClose');
  els.menuDrawer = $('menuDrawer');
  els.scrim = $('scrim');

  els.btnCart = $('btnCart');
  els.btnCartClose = $('btnCartClose');
  els.btnCartContinue = $('btnCartContinue');
  els.cartDrawer = $('cartDrawer');
  els.cartDrawerBody = $('cartDrawerBody');
  els.cartDrawerFoot = $('cartDrawerFoot');
  els.cartDrawerCount = $('cartDrawerCount');
  els.cartDrawerTotal = $('cartDrawerTotal');

  els.btnFav = $('btnFav');
  els.favBadge = $('favBadge');

  els.catalogCta = $('catalogCta');
  els.catalogCtaCount = $('catalogCtaCount');

  /* Ribbons (cards "pra você") */
  els.ribbonRecent = $('ribbonRecent');
  els.ribbonRecentLink = $('ribbonRecentLink');
  els.ribbonRecentImg = $('ribbonRecentImg');
  els.ribbonRecentName = $('ribbonRecentName');
  els.ribbonRecentPrice = $('ribbonRecentPrice');

  els.ribbonCart = $('ribbonCart');
  els.ribbonCartImg = $('ribbonCartImg');
  els.ribbonCartName = $('ribbonCartName');
  els.ribbonCartMeta = $('ribbonCartMeta');

  els.ribbonHot = $('ribbonHot');
  els.ribbonHotLink = $('ribbonHotLink');
  els.ribbonHotImg = $('ribbonHotImg');
  els.ribbonHotName = $('ribbonHotName');
  els.ribbonHotPrice = $('ribbonHotPrice');
  els.ribbonHotPriceOld = $('ribbonHotPriceOld');
  els.ribbonHotDiscount = $('ribbonHotDiscount');
}

function showError() {
  els.grid.hidden = true;
  els.error.hidden = false;
  els.catalogCta.hidden = true;
}

function renderFeatured() {
  /* Top 12 por rating, com pequena diversidade de categoria pra não viciar
   * todos os destaques numa categoria só. */
  const sorted = state.allProducts
    .slice()
    .sort((a, b) => (b.rating?.rate ?? 0) - (a.rating?.rate ?? 0));

  const featured = [];
  const categoryCount = {};
  const MAX_PER_CAT = 3;

  /* Primeira passada: respeitando limite por categoria */
  for (const p of sorted) {
    if (featured.length >= HOME_LIMIT) break;
    const cat = p.category;
    if ((categoryCount[cat] || 0) >= MAX_PER_CAT) continue;
    featured.push(p);
    categoryCount[cat] = (categoryCount[cat] || 0) + 1;
  }
  /* Completa se faltou (caso o limite por categoria tenha barrado demais) */
  for (const p of sorted) {
    if (featured.length >= HOME_LIMIT) break;
    if (!featured.includes(p)) featured.push(p);
  }

  IpeRender.productGrid(featured, els.grid);

  const remaining = state.allProducts.length - featured.length;
  if (remaining > 0) {
    els.catalogCtaCount.textContent = `+${remaining}`;
    els.catalogCta.hidden = false;
  } else {
    els.catalogCta.hidden = true;
  }
}

async function loadAll() {
  els.grid.hidden = false;
  els.error.hidden = true;
  IpeRender.skeletonGrid(els.grid, HOME_LIMIT);
  try {
    const products = await IpeAPI.getProducts();
    state.allProducts = products;
    if (els.metaProducts) els.metaProducts.textContent = `${products.length}`;
    renderFeatured();
    renderRibbons();
    populateMoments();
    handlePendingIntent();
  } catch (err) {
    console.error('[Ipê] Falha ao carregar:', err);
    showError();
  }
}

/* === MOMENTS (foto real de produto top-rated por categoria) === */

function populateMoments() {
  /* Pega o produto top-rated com estoque de cada categoria configurada
   * em data-mom-cat e injeta foto + tag de preço. */
  const cards = document.querySelectorAll('.mom[data-mom-cat]');
  cards.forEach((card) => {
    const cat = card.dataset.momCat;
    const product = state.allProducts
      .filter((p) => p.category === cat && (p.stock || 0) > 0)
      .sort((a, b) => (b.rating?.rate ?? 0) - (a.rating?.rate ?? 0))[0];
    if (!product) return;

    const img = card.querySelector('.mom-img');
    const tag = card.querySelector('.mom-product-tag');
    if (img) {
      img.src = product.image;
      img.alt = product.title;
    }
    if (tag) {
      const price = formatBRL(product.price);
      const hasDiscount = (product.discountPercentage || 0) >= 5;
      if (hasDiscount) {
        const old = product.price / (1 - product.discountPercentage / 100);
        tag.innerHTML = `
          <small>de ${formatBRL(old)}</small>
          <strong>por ${price}</strong>
        `;
      } else {
        tag.innerHTML = `<strong>${price}</strong>`;
      }
      tag.hidden = false;
    }
    /* Atualiza href pra apontar pro produto se quiser navegar direto */
    /* (Mantemos o catálogo como destino, clica na seção, vê tudo) */
  });
}

/* === RIBBONS (pra você) === */

function readRecent() {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/* Popula os 3 cards dinâmicos: visto recentemente, continue comprando, em alta. */
function renderRibbons() {
  renderRibbonRecent();
  renderRibbonCart();
  renderRibbonHot();
}

function renderRibbonRecent() {
  const ids = readRecent();
  if (ids.length === 0) {
    els.ribbonRecent.hidden = true;
    return;
  }
  const product = state.allProducts.find((p) => p.id === ids[0]);
  if (!product) {
    els.ribbonRecent.hidden = true;
    return;
  }
  els.ribbonRecentImg.src = product.image;
  els.ribbonRecentImg.alt = product.title;
  els.ribbonRecentName.textContent = product.title;
  els.ribbonRecentPrice.textContent = formatBRL(product.price);
  els.ribbonRecentLink.href = `produto.html?id=${encodeURIComponent(product.id)}`;
  els.ribbonRecent.hidden = false;
}

function renderRibbonCart() {
  const items = IpeCart.read();
  if (items.length === 0) {
    els.ribbonCart.hidden = true;
    return;
  }
  const item = items[0];
  els.ribbonCartImg.src = item.image;
  els.ribbonCartImg.alt = item.title;
  els.ribbonCartName.textContent = item.title;
  const totalCount = items.reduce((s, i) => s + i.qty, 0);
  const totalBRL = IpeCart.totalBRL().toLocaleString('pt-BR', {
    style: 'currency', currency: 'BRL', minimumFractionDigits: 2,
  });
  els.ribbonCartMeta.textContent = `${totalCount} ${totalCount === 1 ? 'item' : 'itens'} · ${totalBRL}`;
  els.ribbonCart.hidden = false;
}

function renderRibbonHot() {
  /* "Em alta agora" = top-rated com desconto, escolhido aleatoriamente
   * pra dar variedade entre reloads. */
  const candidates = state.allProducts.filter(
    (p) => (p.rating?.rate ?? 0) >= 4.4 && (p.discountPercentage ?? 0) >= 5,
  );
  if (candidates.length === 0) {
    els.ribbonHot.hidden = true;
    return;
  }
  const product = candidates[Math.floor(Math.random() * candidates.length)];
  els.ribbonHotImg.src = product.image;
  els.ribbonHotImg.alt = product.title;
  els.ribbonHotName.textContent = product.title;
  els.ribbonHotPrice.textContent = formatBRL(product.price);
  els.ribbonHotLink.href = `produto.html?id=${encodeURIComponent(product.id)}`;

  if (product.discountPercentage >= 5) {
    const oldPrice = product.price / (1 - product.discountPercentage / 100);
    els.ribbonHotPriceOld.textContent = formatBRL(oldPrice);
    els.ribbonHotDiscount.textContent = `-${Math.round(product.discountPercentage)}%`;
  } else {
    els.ribbonHotPriceOld.textContent = '';
    els.ribbonHotDiscount.textContent = '';
  }
  els.ribbonHot.hidden = false;
}

/* === FAVORITES BADGE === */

function refreshFavBadge() {
  const total = IpeFavorites.count();
  if (total > 0) {
    els.favBadge.textContent = total > 99 ? '99+' : String(total);
    els.favBadge.hidden = false;
  } else {
    els.favBadge.hidden = true;
  }
}

/* === CART DRAWER === */

function openCartDrawer() {
  refreshCartDrawer();
  IpeUI.openDrawer(els.cartDrawer, els.scrim);
}

function closeCartDrawer() {
  IpeUI.closeDrawer(els.cartDrawer, els.scrim);
}

function refreshCartDrawer() {
  const items = IpeCart.read();
  const count = items.reduce((s, i) => s + i.qty, 0);
  els.cartDrawerCount.textContent = `${count} ${count === 1 ? 'item' : 'itens'}`;
  IpeCart.renderInto(els.cartDrawerBody, { compact: true });
  if (items.length === 0) {
    els.cartDrawerFoot.hidden = true;
  } else {
    els.cartDrawerFoot.hidden = false;
    els.cartDrawerTotal.textContent = IpeCart.totalBRL().toLocaleString('pt-BR', {
      style: 'currency', currency: 'BRL', minimumFractionDigits: 2,
    });
  }
}

/* === MENU DRAWER === */

function openMenu() {
  els.btnMenu.setAttribute('aria-expanded', 'true');
  IpeUI.openDrawer(els.menuDrawer, els.scrim);
}

function closeMenu() {
  els.btnMenu.setAttribute('aria-expanded', 'false');
  IpeUI.closeDrawer(els.menuDrawer, els.scrim);
}

/* === SEARCH (redireciona pro catálogo) === */

function gotoCatalog({ q = '', cat = '' } = {}) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (cat) params.set('cat', cat);
  const qs = params.toString();
  location.href = 'catalogo.html' + (qs ? `?${qs}` : '');
}

function onSearchSubmit(e) {
  e.preventDefault();
  const q = els.searchInput.value.trim();
  gotoCatalog({ q });
}

function onNavSearchSubmit(e) {
  e.preventDefault();
  const q = els.navSearchInput.value.trim();
  gotoCatalog({ q });
}

function onSearchClear() {
  els.searchInput.value = '';
  els.searchClear.hidden = true;
  els.searchInput.focus();
}

function onSearchInputChange() {
  els.searchClear.hidden = !els.searchInput.value;
  renderSearchDropdown(els.searchInput.value);
}

/* === AUTOCOMPLETE === */

function renderSearchDropdown(query) {
  const dd = els.searchDropdown;
  if (!dd) return;
  const q = (query || '').trim().toLowerCase();

  if (q.length < 2 || state.allProducts.length === 0) {
    dd.hidden = true;
    return;
  }

  /* Categorias matching */
  const allCats = [...new Set(state.allProducts.map((p) => p.category))];
  const matchedCats = allCats
    .map((cat) => ({
      slug: cat,
      label: IpeAPI.labelForCategory(cat),
      count: state.allProducts.filter((p) => p.category === cat).length,
    }))
    .filter((c) => c.slug.toLowerCase().includes(q) || c.label.toLowerCase().includes(q))
    .slice(0, 4);

  /* Produtos matching */
  const matchedProducts = state.allProducts
    .filter((p) => {
      const t = (p.title || '').toLowerCase();
      const b = (p.brand || '').toLowerCase();
      const c = (p.category || '').toLowerCase();
      return t.includes(q) || b.includes(q) || c.includes(q);
    })
    .slice(0, 6);

  if (matchedCats.length === 0 && matchedProducts.length === 0) {
    dd.innerHTML = `
      <div class="search-dropdown-empty">
        Nada com <strong>"${escapeHtml(q)}"</strong>. Tenta outra coisa?
      </div>
    `;
    dd.hidden = false;
    return;
  }

  let html = '';

  if (matchedCats.length > 0) {
    html += `<div class="search-dropdown-section">`;
    html += `<div class="search-dropdown-section-title">Categorias</div>`;
    matchedCats.forEach((c) => {
      html += `
        <a class="search-dropdown-item" href="catalogo.html?cat=${encodeURIComponent(c.slug)}">
          <span class="search-dropdown-cat">${escapeHtml(c.label)}</span>
          <span class="search-dropdown-cat-count">${c.count} ${c.count === 1 ? 'produto' : 'produtos'}</span>
        </a>
      `;
    });
    html += `</div>`;
  }

  if (matchedProducts.length > 0) {
    html += `<div class="search-dropdown-section">`;
    html += `<div class="search-dropdown-section-title">Produtos</div>`;
    matchedProducts.forEach((p) => {
      const cat = IpeAPI.labelForCategory(p.category);
      const brandLine = p.brand ? `${escapeHtml(p.brand)} · ${escapeHtml(cat)}` : escapeHtml(cat);
      html += `
        <a class="search-dropdown-item" href="produto.html?id=${encodeURIComponent(p.id)}">
          <div class="search-dropdown-item-img">
            <img src="${escapeHtml(p.image)}" alt="" loading="lazy" />
          </div>
          <div class="search-dropdown-item-info">
            <div class="search-dropdown-item-name">${escapeHtml(p.title)}</div>
            <div class="search-dropdown-item-meta">${brandLine}</div>
          </div>
          <div class="search-dropdown-item-price">${formatBRL(p.price)}</div>
        </a>
      `;
    });
    html += `</div>`;
  }

  html += `
    <a class="search-dropdown-all" href="catalogo.html?q=${encodeURIComponent(q)}">
      Ver todos os resultados pra <strong>"${escapeHtml(q)}"</strong> →
    </a>
  `;

  dd.innerHTML = html;
  dd.hidden = false;
}

function hideSearchDropdown() {
  if (els.searchDropdown) els.searchDropdown.hidden = true;
}

function onSearchSuggest(e) {
  const btn = e.target.closest('button[data-q]');
  if (!btn) return;
  const value = btn.dataset.q;
  /* Se for slug de categoria conhecida, manda como cat. */
  const knownCats = [
    'beauty','fragrances','furniture','groceries','home-decoration','kitchen-accessories',
    'laptops','mens-shirts','mens-shoes','mens-watches','mobile-accessories','motorcycle',
    'skin-care','smartphones','sports-accessories','sunglasses','tablets','tops','vehicle',
    'womens-bags','womens-dresses','womens-jewellery','womens-shoes','womens-watches',
  ];
  if (knownCats.includes(value)) {
    gotoCatalog({ cat: value });
  } else {
    gotoCatalog({ q: btn.textContent.trim() });
  }
}

/* === GRID CLICK (favoritos + add to cart) === */

function onGridClick(e) {
  const fav = e.target.closest('[data-action="toggle-fav"]');
  if (fav) {
    e.preventDefault();
    e.stopPropagation();
    const id = Number(fav.dataset.id);
    const isNowFav = IpeFavorites.toggle(id);
    IpeRender.refreshFavButton(id);
    refreshFavBadge();
    IpeUI.toast({
      title: isNowFav ? 'Salvo nos favoritos' : 'Removido dos favoritos',
      msg: isNowFav ? 'Cê pode ver tudo na sua lista de favoritos.' : '',
      timeout: 2400,
    });
    return;
  }

  const cta = e.target.closest('[data-action="add-to-cart"]');
  if (cta && !cta.disabled) {
    e.preventDefault();
    e.stopPropagation();
    const id = Number(cta.dataset.id);
    const product = state.allProducts.find((p) => p.id === id);
    if (!product) return;
    IpeAuth.requireLogin(
      () => addToCart(product),
      { type: 'add-to-cart', productId: id },
    );
  }
}

function addToCart(product) {
  IpeCart.add(product);
  refreshCartDrawer();
  IpeUI.toast({
    title: 'Adicionado ao carrinho',
    msg: product.title.length > 60 ? product.title.slice(0, 57) + '…' : product.title,
    action: { label: 'Ver carrinho', onClick: openCartDrawer },
    timeout: 4000,
  });
}

function handlePendingIntent() {
  const intent = IpeAuth.takeIntent();
  if (!intent) return;
  if (intent.type === 'add-to-cart' && IpeAuth.isLoggedIn()) {
    const product = state.allProducts.find((p) => p.id === Number(intent.productId));
    if (product) addToCart(product);
  }
}

function onScroll() {
  const past = window.scrollY > 200;
  els.nav.classList.toggle('is-scrolled', past);
}

/* === BOOT === */

function init() {
  bindEls();
  IpeCart.refreshBadge();
  refreshFavBadge();
  IpeUI.initGlobalCloses();

  els.searchInput.addEventListener('input', IpeFilters.debounce(onSearchInputChange, 180));
  els.searchForm.addEventListener('submit', onSearchSubmit);
  els.searchClear.addEventListener('click', () => { onSearchClear(); hideSearchDropdown(); });
  els.searchSuggest.addEventListener('click', onSearchSuggest);

  /* Dropdown autocomplete: focus mostra (se já tiver query), blur esconde com delay
   * pra clique no item registrar antes de o dropdown sumir. */
  els.searchInput.addEventListener('focus', () => {
    if (els.searchInput.value.trim().length >= 2) {
      renderSearchDropdown(els.searchInput.value);
    }
  });
  els.searchInput.addEventListener('blur', () => {
    setTimeout(hideSearchDropdown, 180);
  });
  els.searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      hideSearchDropdown();
      els.searchInput.blur();
    }
  });
  els.grid.addEventListener('click', onGridClick);
  els.retry.addEventListener('click', loadAll);

  if (els.navSearchInput) {
    els.navSearchForm.addEventListener('submit', onNavSearchSubmit);
  }

  els.btnMenu.addEventListener('click', openMenu);
  els.btnMenuClose.addEventListener('click', closeMenu);
  els.menuDrawer.querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', () => closeMenu());
  });

  /* Ícone do carrinho na nav é um <a href="carrinho.html"> agora, clique
   * vai direto pra página completa (padrão Amazon/Mercado Livre).
   * O drawer continua existindo, mas só abre via toast "Ver carrinho"
   * depois de adicionar um item (peek contextual). */
  els.btnCartClose.addEventListener('click', closeCartDrawer);
  els.btnCartContinue.addEventListener('click', closeCartDrawer);
  IpeCart.wireContainer(els.cartDrawerBody, { onChange: refreshCartDrawer });

  /* Coração agora é <a href="favoritos.html"> (era botão com toast).
   * Fechamos o loop: usuário clica → vê todos os favoritos numa página dedicada. */

  /* Ribbon do carrinho atualiza junto com o carrinho */
  window.addEventListener('ipe:cart-changed', () => {
    refreshCartDrawer();
    renderRibbonCart();
  });
  window.addEventListener('ipe:fav-changed', refreshFavBadge);
  window.addEventListener('scroll', onScroll, { passive: true });

  loadAll();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
