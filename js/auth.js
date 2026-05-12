/* IpêMercado, auth.js
 * Auth fake (só localStorage). Gate de "tentar comprar" com retorno via ?next=.
 */

const AUTH_KEY = 'ipemercado:user';
const INTENT_KEY = 'ipemercado:pending-intent';

const IpeAuth = {
  current() {
    try {
      const raw = localStorage.getItem(AUTH_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  isLoggedIn() {
    return !!this.current();
  },

  login(user) {
    localStorage.setItem(AUTH_KEY, JSON.stringify(user));
    window.dispatchEvent(new CustomEvent('ipe:auth-changed', { detail: { user } }));
  },

  logout() {
    localStorage.removeItem(AUTH_KEY);
    window.dispatchEvent(new CustomEvent('ipe:auth-changed', { detail: { user: null } }));
  },

  /* Gate antes de uma ação privilegiada (ex.: pôr no carrinho).
   * Salva intenção em sessionStorage e redireciona para login com ?next=.
   */
  requireLogin(onAllow, intent) {
    if (this.isLoggedIn()) {
      onAllow();
      return;
    }
    if (intent) {
      try { sessionStorage.setItem(INTENT_KEY, JSON.stringify(intent)); } catch {}
    }
    const next = encodeURIComponent(location.pathname + location.search + location.hash);
    location.href = `login.html?next=${next}`;
  },

  takeIntent() {
    try {
      const raw = sessionStorage.getItem(INTENT_KEY);
      if (!raw) return null;
      sessionStorage.removeItem(INTENT_KEY);
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },
};

window.IpeAuth = IpeAuth;
