/* IpêMercado, checkout-page.js
 * Multi-step checkout: endereço → pagamento → revisão → confirmar.
 * Salva o pedido em IpeOrders ao confirmar e redireciona pra pedidos.html.
 */

const SHIPPING_THRESHOLD_BRL = 79;
const SHIPPING_FEE_BRL = 19.90;
const PIX_DISCOUNT = 0.05;

const state = {
  step: 1,
  address: {},
  payment: { method: 'pix' },
};

const els = {
  /* Stepper */
  steps: document.querySelectorAll('.checkout-step'),
  lines: document.querySelectorAll('.checkout-step-line'),
  panels: document.querySelectorAll('.checkout-step-panel'),

  /* Navigation */
  btnPrev: document.getElementById('btnPrev'),
  btnNext: document.getElementById('btnNext'),
  btnConfirm: document.getElementById('btnConfirm'),

  /* Forms */
  formAddress: document.getElementById('formAddress'),
  formPayment: document.getElementById('formPayment'),

  /* Address fields */
  addrCep: document.getElementById('addrCep'),
  addrUf: document.getElementById('addrUf'),
  addrRua: document.getElementById('addrRua'),
  addrNum: document.getElementById('addrNum'),
  addrCompl: document.getElementById('addrCompl'),
  addrBairro: document.getElementById('addrBairro'),
  addrCidade: document.getElementById('addrCidade'),
  saveAddress: document.getElementById('saveAddress'),

  /* Payment */
  paymentMethods: document.querySelectorAll('.payment-method'),

  /* Review */
  reviewAddress: document.getElementById('reviewAddress'),
  reviewPayment: document.getElementById('reviewPayment'),
  reviewItems: document.getElementById('reviewItems'),
  acceptTerms: document.getElementById('acceptTerms'),

  /* Summary */
  summaryItems: document.getElementById('summaryItems'),
  summarySubtotal: document.getElementById('summarySubtotal'),
  summaryShipping: document.getElementById('summaryShipping'),
  summaryPixRow: document.getElementById('summaryPixRow'),
  summaryPix: document.getElementById('summaryPix'),
  summaryTotal: document.getElementById('summaryTotal'),

  /* Success modal */
  successModal: document.getElementById('checkoutSuccess'),
  successOrderId: document.getElementById('successOrderId'),
  successTotal: document.getElementById('successTotal'),
  successEta: document.getElementById('successEta'),
};

function brl(n) {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 });
}

function escapeHTML(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

/* === SUMMARY (sidebar sempre visível) === */

function calcTotals() {
  const items = IpeCart.read();
  const subtotal = IpeCart.totalBRL();
  let shipping = subtotal >= SHIPPING_THRESHOLD_BRL || subtotal === 0 ? 0 : SHIPPING_FEE_BRL;
  const pixDiscount = (state.payment.method === 'pix' && subtotal > 0) ? subtotal * PIX_DISCOUNT : 0;
  const total = Math.max(0, subtotal + shipping - pixDiscount);
  return { items, subtotal, shipping, pixDiscount, total };
}

function renderSummary() {
  const { items, subtotal, shipping, pixDiscount, total } = calcTotals();

  /* Lista compacta de items */
  els.summaryItems.innerHTML = items.map((item) => `
    <div class="summary-item">
      <div class="summary-item-img">
        <img src="${escapeHTML(item.image)}" alt="" loading="lazy" />
      </div>
      <div>
        <div class="summary-item-name">${escapeHTML(item.title)}</div>
        <div class="summary-item-qty">${item.qty}x · ${brl(item.price * 5.2)}</div>
      </div>
      <div class="summary-item-price">${brl(item.price * item.qty * 5.2)}</div>
    </div>
  `).join('');

  els.summarySubtotal.textContent = brl(subtotal);
  els.summaryShipping.textContent = shipping === 0 ? 'GRÁTIS' : brl(shipping);
  els.summaryShipping.style.color = shipping === 0 ? 'var(--brasil-green-deep)' : '';

  if (pixDiscount > 0) {
    els.summaryPixRow.hidden = false;
    els.summaryPix.textContent = `−${brl(pixDiscount)}`;
  } else {
    els.summaryPixRow.hidden = true;
  }

  els.summaryTotal.textContent = brl(total);
}

/* === STEPPER === */

function goToStep(n) {
  state.step = n;

  /* Update step indicators */
  els.steps.forEach((step) => {
    const stepNum = Number(step.dataset.step);
    step.classList.toggle('is-active', stepNum === n);
    step.classList.toggle('is-done', stepNum < n);
  });
  els.lines.forEach((line, i) => {
    line.classList.toggle('is-done', i + 1 < n);
  });

  /* Show only the active panel */
  els.panels.forEach((panel) => {
    const panelNum = Number(panel.dataset.panel);
    panel.hidden = panelNum !== n;
  });

  /* Button visibility */
  els.btnPrev.hidden = n === 1;
  els.btnNext.hidden = n === 3;
  els.btnConfirm.hidden = n !== 3;

  /* If reaching step 3, populate review */
  if (n === 3) populateReview();

  /* Scroll up suavemente */
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function next() {
  if (state.step === 1 && !validateAddress()) return;
  if (state.step === 2 && !validatePayment()) return;
  if (state.step < 3) goToStep(state.step + 1);
}

function prev() {
  if (state.step > 1) goToStep(state.step - 1);
}

/* === VALIDATION === */

function setError(input, msg) {
  const field = input.closest('.field');
  if (!field) return;
  const err = field.querySelector('.field-error');
  if (msg) {
    if (err) { err.textContent = msg; err.hidden = false; }
    input.style.borderColor = 'var(--accent-red)';
  } else {
    if (err) { err.hidden = true; err.textContent = ''; }
    input.style.borderColor = '';
  }
}

function validateAddress() {
  let bad = false;
  const cep = els.addrCep.value.replace(/\D/g, '');
  if (cep.length !== 8) { setError(els.addrCep, 'CEP precisa ter 8 dígitos.'); bad = true; }
  else setError(els.addrCep, '');

  ['addrRua', 'addrNum', 'addrBairro', 'addrCidade'].forEach((id) => {
    const el = els[id];
    if (!el.value.trim()) { setError(el, 'Esse campo é obrigatório.'); bad = true; }
    else setError(el, '');
  });

  if (!els.addrUf.value) { bad = true; els.addrUf.style.borderColor = 'var(--accent-red)'; }
  else els.addrUf.style.borderColor = '';

  if (bad) {
    IpeUI.toast({
      title: 'Confere o endereço',
      msg: 'Alguns campos precisam ser preenchidos.',
      type: 'error',
      timeout: 2400,
    });
    return false;
  }

  state.address = {
    cep: els.addrCep.value,
    uf: els.addrUf.value,
    rua: els.addrRua.value.trim(),
    num: els.addrNum.value.trim(),
    complemento: els.addrCompl.value.trim(),
    bairro: els.addrBairro.value.trim(),
    cidade: els.addrCidade.value.trim(),
  };

  if (els.saveAddress.checked) {
    try { localStorage.setItem('ipemercado:address', JSON.stringify(state.address)); } catch {}
  }

  return true;
}

function validatePayment() {
  const method = state.payment.method;
  if (method === 'credit') {
    const num = document.getElementById('ccNumber').value.replace(/\s/g, '');
    const name = document.getElementById('ccName').value.trim();
    const expiry = document.getElementById('ccExpiry').value.trim();
    const cvv = document.getElementById('ccCvv').value.trim();
    const installments = document.getElementById('ccInstallments').value;
    let bad = false;
    if (num.length < 13) bad = true;
    if (name.length < 3) bad = true;
    if (!/^\d{2}\/\d{2}$/.test(expiry)) bad = true;
    if (cvv.length < 3) bad = true;
    if (bad) {
      IpeUI.toast({
        title: 'Cartão incompleto',
        msg: 'Preenche os dados do cartão pra continuar.',
        type: 'error',
        timeout: 2600,
      });
      return false;
    }
    state.payment = {
      method: 'credit',
      last4: num.slice(-4),
      name: name.toUpperCase(),
      installments: Number(installments),
    };
  } else if (method === 'pix') {
    state.payment = { method: 'pix' };
  } else if (method === 'boleto') {
    state.payment = { method: 'boleto' };
  }
  return true;
}

/* === PAYMENT METHOD SELECT === */

function onPaymentMethodChange(e) {
  if (e.target.name !== 'method') return;
  state.payment.method = e.target.value;

  els.paymentMethods.forEach((m) => {
    const input = m.querySelector('input[type="radio"]');
    const isSelected = input.checked;
    m.classList.toggle('is-selected', isSelected);
    const detail = m.querySelector('.payment-method-detail');
    if (detail) detail.hidden = !isSelected;
  });

  renderSummary();
}

/* === REVIEW STEP === */

function populateReview() {
  /* Endereço */
  const a = state.address;
  let addrText = `${a.rua}, <strong>${a.num}</strong>`;
  if (a.complemento) addrText += `, ${a.complemento}`;
  addrText += `<br>${a.bairro} · ${a.cidade}/${a.uf} · CEP <strong>${a.cep}</strong>`;
  els.reviewAddress.innerHTML = addrText;

  /* Pagamento */
  const p = state.payment;
  let payText = '';
  if (p.method === 'pix') {
    payText = '<strong>PIX</strong> · 5% off no total · aprovação em segundos';
  } else if (p.method === 'credit') {
    payText = `Cartão de crédito final <strong>${p.last4}</strong> · <strong>${p.installments}x sem juros</strong>`;
  } else if (p.method === 'boleto') {
    payText = '<strong>Boleto bancário</strong> · vencimento em 3 dias úteis · pedido separado após pagamento';
  }
  els.reviewPayment.innerHTML = payText;

  /* Items */
  const items = IpeCart.read();
  els.reviewItems.innerHTML = items.map((item) => `
    <div class="review-item">
      <div class="review-item-img">
        <img src="${escapeHTML(item.image)}" alt="" loading="lazy" />
      </div>
      <div class="review-item-info">
        <div class="review-item-name">${escapeHTML(item.title)}</div>
        <div class="review-item-meta">${item.qty}x · ${escapeHTML(IpeAPI.labelForCategory(item.category))}</div>
      </div>
      <div class="review-item-price">${brl(item.price * item.qty * 5.2)}</div>
    </div>
  `).join('');
}

/* === CONFIRM === */

function confirmOrder() {
  if (!els.acceptTerms.checked) {
    IpeUI.toast({
      title: 'Aceite os termos',
      msg: 'Marca o checkbox pra confirmar a compra.',
      type: 'error',
      timeout: 2400,
    });
    return;
  }

  const totals = calcTotals();
  if (totals.total === 0) return;

  const order = {
    id: IpeOrders.generateId(),
    createdAt: Date.now(),
    items: IpeCart.read(),
    subtotal: totals.subtotal,
    shipping: totals.shipping,
    discount: totals.pixDiscount,
    total: totals.total,
    address: state.address,
    payment: state.payment,
    etaDays: state.payment.method === 'boleto' ? 5 : 3,
  };

  IpeOrders.save(order);
  IpeCart.clear();

  /* Show success modal */
  els.successOrderId.textContent = order.id;
  els.successTotal.textContent = brl(order.total);
  els.successEta.textContent = `${order.etaDays} dias úteis`;
  els.successModal.hidden = false;
  document.body.classList.add('is-locked');
}

/* === BOOT === */

function init() {
  /* Auth: requer login */
  if (!IpeAuth.isLoggedIn()) {
    const next = encodeURIComponent(location.pathname);
    location.replace(`login.html?next=${next}`);
    return;
  }

  /* Carrinho vazio: volta */
  const items = IpeCart.read();
  if (items.length === 0) {
    location.replace('carrinho.html');
    return;
  }

  /* Restaura endereço salvo */
  try {
    const saved = JSON.parse(localStorage.getItem('ipemercado:address') || 'null');
    if (saved) {
      els.addrCep.value = saved.cep || '';
      els.addrUf.value = saved.uf || 'SP';
      els.addrRua.value = saved.rua || '';
      els.addrNum.value = saved.num || '';
      els.addrCompl.value = saved.complemento || '';
      els.addrBairro.value = saved.bairro || '';
      els.addrCidade.value = saved.cidade || '';
    }
  } catch {}

  renderSummary();

  els.btnNext.addEventListener('click', next);
  els.btnPrev.addEventListener('click', prev);
  els.btnConfirm.addEventListener('click', confirmOrder);

  /* Payment radio change */
  document.querySelectorAll('input[name="method"]').forEach((r) => {
    r.addEventListener('change', onPaymentMethodChange);
  });
  /* Click no card inteiro seleciona o radio */
  els.paymentMethods.forEach((m) => {
    m.addEventListener('click', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'A' || e.target.tagName === 'LABEL') return;
      const radio = m.querySelector('input[type="radio"]');
      if (radio && !radio.checked) {
        radio.checked = true;
        radio.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
  });

  /* Review "Editar" buttons */
  document.querySelectorAll('[data-go-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const n = Number(btn.dataset.goStep);
      goToStep(n);
    });
  });

  /* Habilita confirm quando termos aceitos */
  els.acceptTerms.addEventListener('change', () => {
    els.btnConfirm.disabled = !els.acceptTerms.checked;
  });

  /* CEP formatting básico */
  els.addrCep.addEventListener('input', () => {
    let v = els.addrCep.value.replace(/\D/g, '').slice(0, 8);
    if (v.length > 5) v = v.slice(0, 5) + '-' + v.slice(5);
    els.addrCep.value = v;
  });

  /* Stubs */
  document.querySelectorAll('[data-stub]').forEach((el) => {
    el.addEventListener('click', (e) => e.preventDefault());
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
