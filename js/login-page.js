/* IpêMercado, login-page.js
 * Lógica do login fake (validação + persistência local).
 */

(function () {
  const tabs = document.querySelectorAll('.login-tab');
  const forms = document.querySelectorAll('.login-form');
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');

  function switchMode(mode) {
    tabs.forEach((t) => {
      const active = t.dataset.mode === mode;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
    forms.forEach((f) => {
      f.hidden = f.dataset.form !== mode;
    });
  }

  /* Inicia no modo certo (?mode=register ou padrão "login"). */
  const params = new URLSearchParams(location.search);
  const mode = params.get('mode') === 'register' ? 'register' : 'login';
  switchMode(mode);

  tabs.forEach((t) => t.addEventListener('click', () => switchMode(t.dataset.mode)));

  /* Switches via "Já tem conta?" / "Cria sua conta." */
  document.querySelectorAll('[data-switch]').forEach((b) => {
    b.addEventListener('click', () => switchMode(b.dataset.switch));
  });

  /* Validação simples + login fake. */
  function setError(id, msg) {
    const el = document.getElementById(id);
    if (!el) return;
    if (msg) {
      el.textContent = msg;
      el.hidden = false;
    } else {
      el.textContent = '';
      el.hidden = true;
    }
  }

  function clearErrors(form) {
    form.querySelectorAll('.field-error').forEach((e) => { e.hidden = true; e.textContent = ''; });
  }

  function isEmail(s) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
  }

  function getNextUrl() {
    const next = new URLSearchParams(location.search).get('next');
    if (!next) return 'index.html';
    /* Segurança: só aceita caminhos relativos. */
    try {
      const decoded = decodeURIComponent(next);
      if (decoded.startsWith('http') || decoded.startsWith('//')) return 'index.html';
      return decoded;
    } catch {
      return 'index.html';
    }
  }

  function flash(title, msg, type = 'default') {
    IpeUI.toast({ title, msg, type, timeout: 2200 });
  }

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    clearErrors(loginForm);
    const email = document.getElementById('loginEmail').value.trim();
    const pass = document.getElementById('loginPass').value;
    let bad = false;
    if (!isEmail(email)) { setError('loginEmailErr', 'Esse e-mail não bateu.'); bad = true; }
    if (pass.length < 4) { setError('loginPassErr', 'Senha curta demais.'); bad = true; }
    if (bad) return;

    /* Login fake, qualquer e-mail+senha "passa". */
    IpeAuth.login({
      name: email.split('@')[0],
      email,
      loggedAt: Date.now(),
    });
    flash('Bem-vindo de volta', 'Te levando pra onde você parou.');
    setTimeout(() => location.href = getNextUrl(), 700);
  });

  registerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    clearErrors(registerForm);
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const pass = document.getElementById('regPass').value;
    const terms = document.getElementById('regTerms').checked;

    let bad = false;
    if (name.length < 2) { setError('regNameErr', 'Como prefere ser chamado?'); bad = true; }
    if (!isEmail(email)) { setError('regEmailErr', 'E-mail inválido.'); bad = true; }
    if (pass.length < 6) { setError('regPassErr', 'Mínimo 6 caracteres.'); bad = true; }
    if (!terms) { flash('Aceite os termos', 'Sem isso não rola, infelizmente.', 'error'); bad = true; }
    if (bad) return;

    IpeAuth.login({ name, email, loggedAt: Date.now() });
    flash('Conta criada 🎉', `Boas-vindas, ${name}!`);
    setTimeout(() => location.href = getNextUrl(), 800);
  });

  /* Se já tá logado, oferece sair. */
  if (IpeAuth.isLoggedIn()) {
    const u = IpeAuth.current();
    flash('Você já tá logado', `Como ${u.email}. Pode continuar.`);
  }
})();
