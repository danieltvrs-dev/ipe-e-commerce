/* IpêMercado, cart-page.js
 * Página dedicada do carrinho. Lista, cupom, total, checkout fake.
 */

const COUPONS = {
  'IPE10': { type: 'percent', value: 0.10, label: '10% off' },
  'BRASIL': { type: 'fixed', value: 20, label: 'R$ 20 off' },
};

const SHIPPING_THRESHOLD_BRL = 79;
const SHIPPING_FEE_BRL = 19.90;

const els = {
  list: document.getElementById('cartList'),
  summary: document.getElementById('cartSummary'),
  sub: document.getElementById('cartPageSub'),
  sumSubtotal: document.getElementById('sumSubtotal'),
  sumShipping: document.getElementById('sumShipping'),
  sumDiscountRow: document.getElementById('sumDiscountRow'),
  sumDiscount: document.getElementById('sumDiscount'),
  sumTotal: document.getElementById('sumTotal'),
  sumInstallments: document.getElementById('sumInstallments'),
  couponInput: document.getElementById('couponInput'),
  couponApply: document.getElementById('couponApply'),
  couponHint: document.getElementById('couponHint'),
  btnCheckout: document.getElementById('btnCheckout'),
  modal: document.getElementById('checkoutModal'),
  checkoutOrderId: document.getElementById('checkoutOrderId'),
  checkoutTotal: document.getElementById('checkoutTotal'),
};

let appliedCoupon = null;

function brl(value) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 });
}

function renderEmpty() {
  els.summary.hidden = true;
  els.list.classList.remove('cart-list');
  els.list.innerHTML = `
    <div class="cart-empty">
      <div class="empty-illustration" aria-hidden="true">
        <svg viewBox="0 0 200 160">
          <path class="stroke" d="M25 40 L45 40 L65 120 L160 120 L175 60 L55 60"/>
          <circle class="stroke" cx="70" cy="140" r="8"/>
          <circle class="stroke" cx="145" cy="140" r="8"/>
          <line class="stroke" x1="85" y1="80" x2="155" y2="80"/>
          <line class="stroke" x1="90" y1="100" x2="150" y2="100"/>
        </svg>
      </div>
      <span class="t-mono-label">№ 00 / VAZIO</span>
      <h3>seu carrinho tá <em class="t-serif">quietinho.</em></h3>
      <p>Que tal dar uma olhada nos achadinhos da home? Tem de tudo um pouco.</p>
      <div class="cart-empty-actions">
        <a class="btn btn-yellow" href="catalogo.html">Ver catálogo</a>
        <a class="btn" href="index.html">Voltar pra home</a>
      </div>
    </div>
  `;
  els.sub.textContent = 'nada por aqui ainda';
}

function renderList() {
  const items = IpeCart.read();
  if (items.length === 0) {
    renderEmpty();
    return;
  }
  els.summary.hidden = false;
  els.list.classList.add('cart-list');
  IpeCart.renderInto(els.list);

  const totalCount = items.reduce((s, i) => s + i.qty, 0);
  els.sub.textContent = `${totalCount} ${totalCount === 1 ? 'item' : 'itens'} · ${items.length} ${items.length === 1 ? 'produto' : 'produtos'} diferentes`;
}

function calcSummary() {
  const items = IpeCart.read();
  const subtotal = IpeCart.totalBRL();
  let shipping = subtotal >= SHIPPING_THRESHOLD_BRL || subtotal === 0 ? 0 : SHIPPING_FEE_BRL;
  let discount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.type === 'percent') discount = subtotal * appliedCoupon.value;
    else if (appliedCoupon.type === 'fixed') discount = Math.min(appliedCoupon.value, subtotal);
  }
  const total = Math.max(0, subtotal + shipping - discount);
  return { items, subtotal, shipping, discount, total };
}

function renderSummary() {
  const { subtotal, shipping, discount, total } = calcSummary();
  els.sumSubtotal.textContent = brl(subtotal);
  els.sumShipping.textContent = subtotal === 0 ? ',' : (shipping === 0 ? 'GRÁTIS' : brl(shipping));
  if (shipping === 0 && subtotal > 0) {
    els.sumShipping.style.color = 'var(--accent-green)';
  } else {
    els.sumShipping.style.color = '';
  }

  if (discount > 0) {
    els.sumDiscountRow.hidden = false;
    els.sumDiscount.textContent = `−${brl(discount)}`;
  } else {
    els.sumDiscountRow.hidden = true;
  }

  els.sumTotal.textContent = brl(total);

  if (total > 0) {
    const installment = total / 12;
    els.sumInstallments.innerHTML = `ou <strong>12x ${brl(installment)}</strong> sem juros`;
  } else {
    els.sumInstallments.textContent = '';
  }

  els.btnCheckout.disabled = total === 0;
}

function applyCoupon() {
  const code = els.couponInput.value.trim().toUpperCase();
  if (!code) {
    appliedCoupon = null;
    renderSummary();
    return;
  }
  const c = COUPONS[code];
  if (!c) {
    IpeUI.toast({
      title: 'Cupom não rolou',
      msg: `O código "${code}" não foi reconhecido.`,
      type: 'error',
      timeout: 2400,
    });
    return;
  }
  appliedCoupon = { code, ...c };
  IpeUI.toast({
    title: `Cupom aplicado: ${code}`,
    msg: `Você ganhou ${c.label}. ✨`,
    timeout: 2400,
  });
  renderSummary();
}

function generateOrderId() {
  return '№ ' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
}

function checkout() {
  const { total } = calcSummary();
  if (total === 0) return;
  IpeAuth.requireLogin(
    () => {
      /* Salva o cupom aplicado pro checkout pegar (se houver) */
      if (appliedCoupon) {
        try { sessionStorage.setItem('ipemercado:checkout-coupon', JSON.stringify(appliedCoupon)); } catch {}
      }
      location.href = 'checkout.html';
    },
    { type: 'checkout' },
  );
}

function init() {
  IpeCart.refreshBadge();
  renderList();
  renderSummary();

  IpeCart.wireContainer(els.list, {
    onChange: () => {
      renderList();
      renderSummary();
    },
  });

  els.couponApply.addEventListener('click', applyCoupon);
  els.couponInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyCoupon();
    }
  });

  els.btnCheckout.addEventListener('click', checkout);

  window.addEventListener('ipe:cart-changed', () => {
    renderList();
    renderSummary();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
