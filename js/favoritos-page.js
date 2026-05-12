/* IpêMercado, favoritos-page.js
 * Página de favoritos. Carrega produtos da API e mostra só os IDs salvos
 * em ipemercado:favorites. Permite remover (toggle pelo coração) e
 * "pôr tudo no carrinho" / "limpar lista".
 */

const els = {
  page: document.getElementById('favsPage'),
  toolbar: document.getElementById('favsToolbar'),
  meta: document.getElementById('favsMeta'),
  grid: document.getElementById('favsGrid'),
  empty: document.getElementById('favsEmpty'),
  sub: document.getElementById('favsSub'),
  btnAddAllToCart: document.getElementById('btnAddAllToCart'),
  btnClearAll: document.getElementById('btnClearAll'),
};

let allProducts = [];

function favProducts() {
  const ids = IpeFavorites.read();
  return ids
    .map((id) => allProducts.find((p) => p.id === id))
    .filter(Boolean);
}

function render() {
  const products = favProducts();
  const total = products.length;

  if (total === 0) {
    els.toolbar.hidden = true;
    els.grid.hidden = true;
    els.empty.hidden = false;
    els.sub.innerHTML = 'sua lista tá <strong>quietinha.</strong>';
    return;
  }

  els.empty.hidden = true;
  els.grid.hidden = false;
  els.toolbar.hidden = false;
  els.sub.innerHTML = `<strong>${total}</strong> ${total === 1 ? 'produto guardado' : 'produtos guardados'} pra mais tarde.`;
  els.meta.innerHTML = `<strong>${total}</strong> ${total === 1 ? 'favorito' : 'favoritos'}`;

  IpeRender.productGrid(products, els.grid);
}

function addAllToCart() {
  const products = favProducts();
  if (products.length === 0) return;

  IpeAuth.requireLogin(
    () => {
      products.forEach((p) => {
        if (p.stock > 0) IpeCart.add(p);
      });
      const inStockCount = products.filter((p) => p.stock > 0).length;
      IpeUI.toast({
        title: `${inStockCount} ${inStockCount === 1 ? 'item adicionado' : 'itens adicionados'}`,
        msg: 'Tá tudo no carrinho. Bora terminar?',
        action: { label: 'Ver carrinho', onClick: () => location.href = 'carrinho.html' },
        timeout: 4000,
      });
    },
    { type: 'add-favorites-to-cart' },
  );
}

function clearAll() {
  if (favProducts().length === 0) return;
  if (!confirm('Tem certeza que quer limpar todos os favoritos?')) return;
  IpeFavorites.read().forEach((id) => IpeFavorites.remove(id));
  render();
  IpeUI.toast({
    title: 'Lista limpa',
    msg: 'Sua lista de favoritos tá zerada.',
    timeout: 2400,
  });
}

function onGridClick(e) {
  const fav = e.target.closest('[data-action="toggle-fav"]');
  if (fav) {
    e.preventDefault();
    e.stopPropagation();
    const id = Number(fav.dataset.id);
    IpeFavorites.toggle(id);
    /* Como acabou de tirar dos favoritos, re-renderiza removendo o card */
    render();
    IpeUI.toast({
      title: 'Removido dos favoritos',
      timeout: 2000,
    });
    return;
  }

  const cta = e.target.closest('[data-action="add-to-cart"]');
  if (cta && !cta.disabled) {
    e.preventDefault();
    e.stopPropagation();
    const id = Number(cta.dataset.id);
    const product = allProducts.find((p) => p.id === id);
    if (!product) return;
    IpeAuth.requireLogin(
      () => {
        IpeCart.add(product);
        IpeUI.toast({
          title: 'Adicionado ao carrinho',
          msg: product.title.length > 60 ? product.title.slice(0, 57) + '…' : product.title,
          action: { label: 'Ver carrinho', onClick: () => location.href = 'carrinho.html' },
          timeout: 3000,
        });
      },
      { type: 'add-to-cart', productId: id },
    );
  }
}

async function init() {
  IpeCart.refreshBadge();
  IpeRender.skeletonGrid(els.grid, 4);

  try {
    allProducts = await IpeAPI.getProducts();
    render();
  } catch (err) {
    console.error('[Ipê] Falha ao carregar favoritos:', err);
    els.grid.hidden = true;
    els.empty.hidden = false;
  }

  els.btnAddAllToCart.addEventListener('click', addAllToCart);
  els.btnClearAll.addEventListener('click', clearAll);
  els.grid.addEventListener('click', onGridClick);

  /* Re-render quando favoritos mudam em outras abas */
  window.addEventListener('ipe:fav-changed', render);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
