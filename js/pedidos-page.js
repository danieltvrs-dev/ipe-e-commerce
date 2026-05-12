/* IpêMercado, pedidos-page.js
 * Lista de pedidos com status dinâmico + estatísticas no hero.
 */

const els = {
  sub: document.getElementById('pedidosSub'),
  list: document.getElementById('pedidosList'),
  empty: document.getElementById('pedidosEmpty'),
  stats: document.getElementById('pedidosStats'),
  statOrdersCount: document.getElementById('statOrdersCount'),
  statTotalSpent: document.getElementById('statTotalSpent'),
  statInTransit: document.getElementById('statInTransit'),
  statDelivered: document.getElementById('statDelivered'),
};

function brl(n) {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 });
}

function formatDate(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

function escapeHTML(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

function renderTimeline(currentStatus) {
  const steps = IpeOrders.statusSteps(); // ['separando', 'a_caminho', 'entregue']
  const currentIdx = IpeOrders.statusIndex(currentStatus);
  const labels = { separando: 'Separando', a_caminho: 'A caminho', entregue: 'Entregue' };
  return `
    <div class="order-timeline">
      ${steps.map((s, i) => {
        const isDone = i < currentIdx;
        const isCurrent = i === currentIdx;
        const cls = isDone ? 'is-done' : isCurrent ? 'is-current' : '';
        return `
          <div class="order-timeline-step ${cls}">
            <span class="order-timeline-dot">${isDone ? '✓' : i + 1}</span>
            <span class="order-timeline-label">${labels[s]}</span>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderOrder(order) {
  const status = IpeOrders.computeStatus(order);
  const statusLabel = IpeOrders.statusLabel(status);
  const itemsCount = order.items.reduce((s, i) => s + (i.qty || 1), 0);
  const visibleThumbs = order.items.slice(0, 4);
  const remaining = order.items.length - visibleThumbs.length;

  return `
    <article class="order-card" data-order-id="${escapeHTML(order.id)}">
      <header class="order-head">
        <div class="order-head-info">
          <span class="order-id">${escapeHTML(order.id)}</span>
          <span class="order-date">${formatDate(order.createdAt)}</span>
        </div>
        <span class="order-status order-status-${status}">${statusLabel}</span>
      </header>

      ${renderTimeline(status)}

      <div class="order-body">
        <div class="order-items-thumbs">
          ${visibleThumbs.map((item) => `
            <div class="order-thumb">
              <img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.title)}" loading="lazy" />
            </div>
          `).join('')}
          ${remaining > 0 ? `<div class="order-thumb order-thumb-more">+${remaining}</div>` : ''}
        </div>
        <div class="order-summary">
          <span class="order-summary-count">${itemsCount} ${itemsCount === 1 ? 'item' : 'itens'} · ${order.items.length} ${order.items.length === 1 ? 'produto' : 'produtos'}</span>
          <span class="order-summary-total">${brl(order.total)}</span>
        </div>
        <div class="order-actions">
          <button class="btn btn-sm" data-action="reorder" data-id="${escapeHTML(order.id)}" type="button">Comprar de novo</button>
          <button class="btn btn-sm btn-ink" data-action="details" data-id="${escapeHTML(order.id)}" type="button">Ver detalhes</button>
        </div>
      </div>
    </article>
  `;
}

function renderStats(orders) {
  if (orders.length === 0) {
    els.stats.hidden = true;
    return;
  }
  els.stats.hidden = false;

  const total = IpeOrders.totalSpent();
  const inTransit = orders.filter((o) => IpeOrders.computeStatus(o) === 'a_caminho').length;
  const delivered = orders.filter((o) => IpeOrders.computeStatus(o) === 'entregue').length;

  /* Counters animados */
  [
    [els.statOrdersCount, orders.length],
    [els.statInTransit, inTransit],
    [els.statDelivered, delivered],
  ].forEach(([el, val]) => {
    el.dataset.target = val;
    el.classList.add('counter');
    el.textContent = val;
  });
  els.statTotalSpent.dataset.target = Math.round(total);
  els.statTotalSpent.dataset.prefix = 'R$ ';
  els.statTotalSpent.classList.add('counter');
  els.statTotalSpent.textContent = brl(total);
}

function render() {
  const orders = IpeOrders.read();

  if (orders.length === 0) {
    els.list.hidden = true;
    els.empty.hidden = false;
    els.sub.innerHTML = 'nenhum pedido ainda, <strong>bora?</strong>';
    els.stats.hidden = true;
    return;
  }

  els.empty.hidden = true;
  els.list.hidden = false;
  els.sub.innerHTML = `<strong>${orders.length}</strong> ${orders.length === 1 ? 'pedido' : 'pedidos'} no histórico.`;

  els.list.innerHTML = orders.map(renderOrder).join('');
  renderStats(orders);
}

function reorder(orderId) {
  const order = IpeOrders.byId(orderId);
  if (!order) return;
  order.items.forEach((item) => {
    IpeCart.add({
      id: item.id,
      title: item.title,
      price: item.price,
      image: item.image,
      category: item.category,
    }, item.qty || 1);
  });
  IpeUI.toast({
    title: 'Itens adicionados',
    msg: `${order.items.length} ${order.items.length === 1 ? 'item adicionado' : 'itens adicionados'} ao carrinho.`,
    action: { label: 'Ver carrinho', onClick: () => location.href = 'carrinho.html' },
    timeout: 3500,
  });
}

function onListClick(e) {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  const id = btn.dataset.id;
  if (action === 'reorder') reorder(id);
  else if (action === 'details') {
    /* Por enquanto, alert simples com os dados. Em v2: modal ou página /pedido/[id] */
    const order = IpeOrders.byId(id);
    if (!order) return;
    const lines = [
      `Pedido ${order.id}`,
      `Data: ${formatDate(order.createdAt)}`,
      `Status: ${IpeOrders.statusLabel(IpeOrders.computeStatus(order))}`,
      `Total: ${brl(order.total)}`,
      order.address ? `Endereço: ${order.address.rua}, ${order.address.num}, ${order.address.cidade}/${order.address.uf}` : '',
      order.payment ? `Pagamento: ${order.payment.method.toUpperCase()}` : '',
    ].filter(Boolean).join('\n');
    alert(lines);
  }
}

function init() {
  IpeCart.refreshBadge();

  /* Auth: requer login */
  if (!IpeAuth.isLoggedIn()) {
    const next = encodeURIComponent(location.pathname);
    location.replace(`login.html?next=${next}`);
    return;
  }

  render();
  els.list.addEventListener('click', onListClick);
  window.addEventListener('ipe:orders-changed', render);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
