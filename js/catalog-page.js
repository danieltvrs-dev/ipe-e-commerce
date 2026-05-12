/* IpêMercado, catalog-page.js
 * Página de catálogo: search + filtros (categoria, preço, desconto, frete, estoque)
 * + sort + paginação "Carregar mais" + URL state.
 */

const PAGE_SIZE = 24;

const state = {
  allProducts: [],
  categories: [],
  query: '',
  category: '',
  price: '',
  onlyDiscount: false,
  onlyFreeShip: false,
  onlyInStock: true,
  sort: 'default',
  visible: PAGE_SIZE,
};

const els = {};

function $(id) { return document.getElementById(id); }

function bindEls() {
  els.nav = $('mainNav');
  els.grid = $('productGrid');
  els.empty = $('stateEmpty');
  els.error = $('stateError');
  els.meta = $('resultsMeta');
  els.catFilters = $('catFilters');
  els.catalogTotal = $('catalogTotal');

  els.searchForm = $('searchForm');
  els.searchInput = $('searchInput');
  els.searchClear = $('searchClear');
  els.navSearchForm = $('navSearchForm');
  els.navSearchInput = $('navSearchInput');

  els.sort = $('sortSelect');
  els.pricePresets = $('pricePresets');
  els.onlyDiscount = $('onlyDiscount');
  els.onlyFreeShip = $('onlyFreeShip');
  els.onlyInStock = $('onlyInStock');

  els.btnClearAll = $('clearAll');
  els.btnClearAllFromEmpty = $('clearAllFromEmpty');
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

  els.loadMoreWrap = $('loadMoreWrap');
  els.btnLoadMore = $('btnLoadMore');
  els.loadMoreCount = $('loadMoreCount');
  els.loadMoreMeta = $('loadMoreMeta');
}

/* === FILTERING === */

function priceMatches(priceBRL, range) {
  if (!range) return true;
  const [min, max] = range.split('-');
  const mn = Number(min) || 0;
  const mx = max ? Number(max) : Infinity;
  return priceBRL >= mn && priceBRL <= mx;
}

function applyFilters() {
  let out = state.allProducts.slice();

  if (state.category) {
    out = out.filter((p) => p.category === state.category);
  }

  if (state.query) {
    const q = state.query.trim().toLowerCase();
    if (q) {
      out = out.filter((p) => {
        const title = (p.title || '').toLowerCase();
        const desc = (p.description || '').toLowerCase();
        const brand = (p.brand || '').toLowerCase();
        const cat = (p.category || '').toLowerCase();
        const labelPt = IpeAPI.labelForCategory(p.category).toLowerCase();
        return title.includes(q) || desc.includes(q) || brand.includes(q) || cat.includes(q) || labelPt.includes(q);
      });
    }
  }

  if (state.price) {
    out = out.filter((p) => priceMatches(p.price * 5.2, state.price));
  }

  if (state.onlyDiscount) {
    out = out.filter((p) => (p.discountPercentage || 0) >= 5);
  }

  if (state.onlyFreeShip) {
    out = out.filter((p) => (p.price * 5.2) > 79);
  }

  if (state.onlyInStock) {
    out = out.filter((p) => (p.stock || 0) > 0);
  }

  out = IpeFilters.sort(out, state.sort);
  return out;
}

function renderResults() {
  const filtered = applyFilters();
  const visible = filtered.slice(0, state.visible);

  IpeRender.resultsMeta(els.meta, {
    total: filtered.length,
    query: state.query,
    category: state.category,
  });

  if (filtered.length === 0) {
    els.grid.hidden = true;
    els.empty.hidden = false;
    els.error.hidden = true;
    els.loadMoreWrap.hidden = true;
    return;
  }

  els.grid.hidden = false;
  els.empty.hidden = true;
  els.error.hidden = true;
  IpeRender.productGrid(visible, els.grid);

  /* Load more */
  if (filtered.length > visible.length) {
    const remaining = filtered.length - visible.length;
    const next = Math.min(remaining, PAGE_SIZE);
    els.btnLoadMore.disabled = false;
    els.loadMoreCount.textContent = `(+${next})`;
    els.loadMoreMeta.textContent = `mostrando ${visible.length} de ${filtered.length}`;
    els.loadMoreWrap.hidden = false;
  } else if (filtered.length > PAGE_SIZE) {
    els.loadMoreCount.textContent = '';
    els.btnLoadMore.disabled = true;
    els.loadMoreCount.textContent = '';
    els.loadMoreMeta.textContent = `${filtered.length} de ${filtered.length} · é tudo!`;
    els.loadMoreWrap.hidden = false;
  } else {
    els.loadMoreWrap.hidden = true;
  }
}

/* === URL STATE === */

function readUrlState() {
  const params = new URLSearchParams(location.search);
  state.query = params.get('q') || '';
  state.category = params.get('cat') || '';
  state.price = params.get('price') || '';
  state.sort = params.get('sort') || 'default';
  if (params.has('discount')) state.onlyDiscount = params.get('discount') === '1';
  if (params.has('freeship')) state.onlyFreeShip = params.get('freeship') === '1';
  if (params.has('stock')) state.onlyInStock = params.get('stock') === '1';
}

function pushUrlState() {
  const params = new URLSearchParams();
  if (state.query) params.set('q', state.query);
  if (state.category) params.set('cat', state.category);
  if (state.price) params.set('price', state.price);
  if (state.sort !== 'default') params.set('sort', state.sort);
  if (state.onlyDiscount) params.set('discount', '1');
  if (state.onlyFreeShip) params.set('freeship', '1');
  if (!state.onlyInStock) params.set('stock', '0');
  const qs = params.toString();
  history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
}

function syncControlsFromState() {
  els.searchInput.value = state.query;
  els.searchClear.hidden = !state.query;
  els.sort.value = state.sort;
  els.onlyDiscount.checked = state.onlyDiscount;
  els.onlyFreeShip.checked = state.onlyFreeShip;
  els.onlyInStock.checked = state.onlyInStock;
  document.querySelectorAll('.price-pill').forEach((b) => {
    b.classList.toggle('is-active', (b.dataset.price || '') === state.price);
  });
}

/* === LOAD === */

async function loadAll() {
  els.grid.hidden = false;
  els.empty.hidden = true;
  els.error.hidden = true;
  IpeRender.skeletonGrid(els.grid, 12);
  try {
    const [products, categories] = await Promise.all([
      IpeAPI.getProducts(),
      IpeAPI.getCategories(),
    ]);
    state.allProducts = products;
    state.categories = categories;

    els.catalogTotal.innerHTML = `<strong>${products.length}</strong> produtos · pra todo gosto, pra todo bolso.`;
    IpeRender.categoryFilters(categories, els.catFilters, state.category);
    renderResults();
  } catch (err) {
    console.error('[Ipê] Falha ao carregar catálogo:', err);
    els.grid.hidden = true;
    els.empty.hidden = true;
    els.error.hidden = false;
  }
}

/* === EVENTS === */

function resetVisible() { state.visible = PAGE_SIZE; }

function onCategoryClick(e) {
  const pill = e.target.closest('.cat-pill');
  if (!pill) return;
  state.category = pill.dataset.cat || '';
  document.querySelectorAll('.cat-pill').forEach((b) => b.classList.toggle('is-active', b === pill));
  resetVisible();
  renderResults();
  pushUrlState();
}

function onPriceClick(e) {
  const pill = e.target.closest('.price-pill');
  if (!pill) return;
  state.price = pill.dataset.price || '';
  document.querySelectorAll('.price-pill').forEach((b) => b.classList.toggle('is-active', b === pill));
  resetVisible();
  renderResults();
  pushUrlState();
}

function onSearchInput() {
  state.query = els.searchInput.value;
  els.searchClear.hidden = !state.query;
  resetVisible();
  renderResults();
  pushUrlState();
  if (els.navSearchInput) els.navSearchInput.value = state.query;
}

function onNavSearchInput() {
  state.query = els.navSearchInput.value;
  els.searchInput.value = state.query;
  els.searchClear.hidden = !state.query;
  resetVisible();
  renderResults();
  pushUrlState();
}

function onSearchSubmit(e) {
  e.preventDefault();
  els.grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function onSearchClear() {
  els.searchInput.value = '';
  if (els.navSearchInput) els.navSearchInput.value = '';
  state.query = '';
  els.searchClear.hidden = true;
  resetVisible();
  renderResults();
  pushUrlState();
  els.searchInput.focus();
}

function onSortChange() {
  state.sort = els.sort.value;
  resetVisible();
  renderResults();
  pushUrlState();
}

function onCheckboxChange() {
  state.onlyDiscount = els.onlyDiscount.checked;
  state.onlyFreeShip = els.onlyFreeShip.checked;
  state.onlyInStock = els.onlyInStock.checked;
  resetVisible();
  renderResults();
  pushUrlState();
}

function clearAll() {
  state.query = '';
  state.category = '';
  state.price = '';
  state.onlyDiscount = false;
  state.onlyFreeShip = false;
  state.onlyInStock = true;
  state.sort = 'default';
  state.visible = PAGE_SIZE;
  syncControlsFromState();
  document.querySelectorAll('.cat-pill').forEach((b) => b.classList.toggle('is-active', !b.dataset.cat));
  renderResults();
  pushUrlState();
}

function onLoadMore() {
  state.visible += PAGE_SIZE;
  renderResults();
  els.loadMoreWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function onGridClick(e) {
  const fav = e.target.closest('[data-action="toggle-fav"]');
  if (fav) {
    e.preventDefault();
    e.stopPropagation();
    const id = Number(fav.dataset.id);
    const isNowFav = IpeFavorites.toggle(id);
    IpeRender.refreshFavButton(id);
    refreshFavBadge();
    IpeUI.toast({ title: isNowFav ? 'Salvo nos favoritos' : 'Removido dos favoritos', timeout: 2000 });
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

/* === CART DRAWER + MENU DRAWER + FAV BADGE === */

function refreshFavBadge() {
  const total = IpeFavorites.count();
  if (total > 0) {
    els.favBadge.textContent = total > 99 ? '99+' : String(total);
    els.favBadge.hidden = false;
  } else {
    els.favBadge.hidden = true;
  }
}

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

function openMenu() {
  els.btnMenu.setAttribute('aria-expanded', 'true');
  IpeUI.openDrawer(els.menuDrawer, els.scrim);
}

function closeMenu() {
  els.btnMenu.setAttribute('aria-expanded', 'false');
  IpeUI.closeDrawer(els.menuDrawer, els.scrim);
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

  /* URL state -> state */
  readUrlState();
  syncControlsFromState();

  /* Search */
  els.searchInput.addEventListener('input', IpeFilters.debounce(onSearchInput, 220));
  els.searchForm.addEventListener('submit', onSearchSubmit);
  els.searchClear.addEventListener('click', onSearchClear);

  if (els.navSearchInput) {
    els.navSearchInput.addEventListener('input', IpeFilters.debounce(onNavSearchInput, 220));
    els.navSearchForm.addEventListener('submit', onSearchSubmit);
    els.navSearchInput.value = state.query;
  }

  /* Filters */
  els.catFilters.addEventListener('click', onCategoryClick);
  els.pricePresets.addEventListener('click', onPriceClick);
  els.onlyDiscount.addEventListener('change', onCheckboxChange);
  els.onlyFreeShip.addEventListener('change', onCheckboxChange);
  els.onlyInStock.addEventListener('change', onCheckboxChange);

  /* Sort */
  els.sort.addEventListener('change', onSortChange);

  /* Clear */
  els.btnClearAll.addEventListener('click', clearAll);
  els.btnClearAllFromEmpty.addEventListener('click', clearAll);

  /* Grid */
  els.grid.addEventListener('click', onGridClick);
  els.retry.addEventListener('click', loadAll);
  els.btnLoadMore.addEventListener('click', onLoadMore);

  /* Drawers */
  els.btnMenu.addEventListener('click', openMenu);
  els.btnMenuClose.addEventListener('click', closeMenu);
  els.menuDrawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => closeMenu()));

  /* Ícone do carrinho na nav é um <a href="carrinho.html">vai direto
   * pra página completa. Drawer só abre via toast "Ver carrinho". */
  els.btnCartClose.addEventListener('click', closeCartDrawer);
  els.btnCartContinue.addEventListener('click', closeCartDrawer);
  IpeCart.wireContainer(els.cartDrawerBody, { onChange: refreshCartDrawer });

  /* Coração no nav é <a href="favoritos.html"> agora, não precisa wiring. */

  window.addEventListener('ipe:cart-changed', refreshCartDrawer);
  window.addEventListener('ipe:fav-changed', refreshFavBadge);
  window.addEventListener('scroll', onScroll, { passive: true });

  loadAll();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
