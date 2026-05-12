/* IpêMercado, conta-page.js
 * Página de conta: avatar com iniciais, stats (pedidos, favoritos, gasto), logout.
 */

const els = {
  avatar: document.getElementById('contaAvatar'),
  name: document.getElementById('contaName'),
  email: document.getElementById('contaEmail'),
  statOrders: document.getElementById('ctaStatOrders'),
  statFavs: document.getElementById('ctaStatFavs'),
  statSpent: document.getElementById('ctaStatSpent'),
  loggedSince: document.getElementById('loggedSince'),
  btnLogout: document.getElementById('btnLogout'),
};

function brl(n) {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 });
}

function initials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatRelativeTime(ts) {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'agora';
  if (mins < 60) return `${mins} ${mins === 1 ? 'minuto' : 'minutos'} atrás`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h atrás`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'ontem';
  if (days < 7) return `${days} dias atrás`;
  return new Date(ts).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

function render() {
  const user = IpeAuth.current();
  if (!user) return;

  /* Nome bonito a partir do email se não tiver nome */
  const displayName = user.name || (user.email.split('@')[0].replace(/[._-]/g, ' '));
  const capitalizedName = displayName.split(' ').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

  els.avatar.textContent = initials(capitalizedName);
  els.name.textContent = capitalizedName;
  els.email.textContent = user.email;

  /* Stats, usa counter animado via data-target */
  const orders = IpeOrders.read();
  const ordersCount = orders.length;
  const favsCount = IpeFavorites.count();
  const totalSpent = IpeOrders.totalSpent();

  els.statOrders.dataset.target = ordersCount;
  els.statOrders.classList.add('counter');
  els.statOrders.textContent = ordersCount;

  els.statFavs.dataset.target = favsCount;
  els.statFavs.classList.add('counter');
  els.statFavs.textContent = favsCount;

  /* Pra valor BRL, usamos counter customizado */
  els.statSpent.dataset.target = Math.round(totalSpent);
  els.statSpent.dataset.prefix = 'R$ ';
  els.statSpent.classList.add('counter');
  els.statSpent.textContent = brl(totalSpent);

  /* Sessão */
  if (user.loggedAt) {
    els.loggedSince.textContent = formatRelativeTime(user.loggedAt);
  } else {
    els.loggedSince.textContent = 'agora';
  }
}

function logout() {
  if (!confirm('Tem certeza que quer sair da conta?')) return;
  IpeAuth.logout();
  IpeUI.toast({
    title: 'Tchau! Volte sempre.',
    timeout: 1500,
  });
  setTimeout(() => location.href = 'index.html', 1100);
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

  els.btnLogout.addEventListener('click', logout);

  /* Cards "stub" mostram toast de "em breve" */
  document.querySelectorAll('[data-stub]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const stub = el.dataset.stub;
      const labels = {
        enderecos: 'Endereços',
        pagamento: 'Pagamento',
        ajuda: 'Ajuda',
      };
      IpeUI.toast({
        title: `${labels[stub] || 'Seção'} em breve`,
        msg: 'Por enquanto, fale com a gente pelo SAC humano.',
        timeout: 2400,
      });
    });
  });

  window.addEventListener('ipe:orders-changed', render);
  window.addEventListener('ipe:fav-changed', render);
  window.addEventListener('ipe:cart-changed', render);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
