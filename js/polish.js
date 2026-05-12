/* IpêMercado, polish.js
 * Polimentos visuais globais: scroll reveals, counter animado, page transitions,
 * cookie banner LGPD, easter egg (Konami code), splash dismissal.
 *
 * Carrega em todas as páginas. Tudo aqui é progressive enhancement ,
 * funciona sem JS (degradação graciosa: reveals ficam visíveis, counter mostra valor final).
 */

(function () {
  'use strict';

  /* === SPLASH DISMISSAL ===
   * Esconde o loading splash quando a página + fonts terminaram de carregar.
   * sessionStorage limita pra só aparecer uma vez por aba (não em navegação interna).
   * SAFETY: dismissa em no máximo 1.5s mesmo se fonts.ready não resolver. */
  const SPLASH_KEY = 'ipemercado:splash-seen';
  const splash = document.querySelector('.splash');
  if (splash) {
    let dismissed = false;
    const dismissSplash = () => {
      if (dismissed) return;
      dismissed = true;
      document.body.classList.add('splash-done');
      try { sessionStorage.setItem(SPLASH_KEY, '1'); } catch {}
      setTimeout(() => splash.remove(), 500);
    };
    if (sessionStorage.getItem(SPLASH_KEY)) {
      /* Já viu nesta sessão: some imediatamente */
      splash.remove();
      dismissed = true;
    } else {
      /* Tenta dismissar quando fonts carregam */
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => setTimeout(dismissSplash, 150));
      }
      /* Fallback: window.load */
      window.addEventListener('load', () => setTimeout(dismissSplash, 200));
      /* Fallback absoluto: nunca demora mais que 1.5s */
      setTimeout(dismissSplash, 1500);
    }
  }

  /* === SCROLL REVEALS ===
   * IntersectionObserver adiciona .in quando o elemento aparece (50% visível).
   * Adicione classe .reveal em qualquer elemento pra animá-lo na entrada. */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

    document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

    /* Auto-tag: seções principais ganham .reveal automaticamente */
    const autoReveal = '.sect-head, .sect > .prods, .moments, .stories, .trust, .manifesto-inner, .seller-cta-inner, .ribbons-inner, .catalog-cta';
    document.querySelectorAll(autoReveal).forEach((el) => {
      if (!el.classList.contains('reveal')) {
        el.classList.add('reveal');
        io.observe(el);
      }
    });
  }

  /* === COUNTER ANIMADO ===
   * <span class="counter" data-target="194" data-prefix="" data-suffix="+">194</span>
   * Anima do 0 até o valor em ~1.4s easeOut. Format preserva prefixo/sufixo. */
  function animateCounter(el) {
    const target = Number(el.dataset.target || el.textContent.replace(/\D/g, '')) || 0;
    if (target === 0) return;
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';
    const duration = 1400;
    const startTime = performance.now();
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);

    function tick(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const value = Math.floor(target * easeOut(progress));
      el.textContent = `${prefix}${value.toLocaleString('pt-BR')}${suffix}`;
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* Trigga counters quando entram no viewport */
  if ('IntersectionObserver' in window) {
    const counterIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          counterIO.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });

    document.querySelectorAll('.counter[data-target]').forEach((el) => counterIO.observe(el));
  }

  /* === PAGE TRANSITIONS ===
   * Fade-out de 200ms ao clicar em link interno antes da navegação. */
  function isInternalLink(a) {
    if (!a || !a.href) return false;
    try {
      const url = new URL(a.href);
      if (url.origin !== location.origin) return false;
      if (a.target === '_blank') return false;
      if (a.hasAttribute('download')) return false;
      if (url.hash && url.pathname === location.pathname) return false; /* hash anchor: não navegar */
      if (a.dataset.noTransition !== undefined) return false;
      return /\.html$/.test(url.pathname) || url.pathname === '/' || url.pathname.endsWith('/');
    } catch {
      return false;
    }
  }

  document.addEventListener('click', (e) => {
    /* Só linha primária + sem modificadores */
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a');
    if (!isInternalLink(a)) return;
    /* Não intercepta cliques dentro do hero slider, deixa a navegação ser instantânea
     * (os CTAs do hero precisam responder rápido pra não interferir no auto-advance). */
    if (a.closest('.hero-slider')) return;
    e.preventDefault();
    document.body.classList.add('is-leaving');
    setTimeout(() => { location.href = a.href; }, 200);
  }, true);

  /* Quando volta via back/forward, reseta o estado */
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) document.body.classList.remove('is-leaving');
  });

  /* === COOKIE BANNER (LGPD) ===
   * Aparece na primeira visita, persistente em localStorage. */
  const COOKIE_KEY = 'ipemercado:cookies-accepted';
  if (!localStorage.getItem(COOKIE_KEY) && !document.querySelector('.cookie-banner')) {
    const banner = document.createElement('aside');
    banner.className = 'cookie-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Aviso de cookies');
    banner.innerHTML = `
      <div class="cookie-banner-inner">
        <div class="cookie-text">
          <strong>A gente usa cookies pra te lembrar.</strong>
          <span>Seu carrinho, favoritos, idioma, tudo salvo no seu navegador. Sem rastreamento de terceiros.</span>
        </div>
        <div class="cookie-actions">
          <button type="button" class="btn btn-sm" data-cookie="reject">Só essenciais</button>
          <button type="button" class="btn btn-sm btn-yellow" data-cookie="accept">Beleza, entendi</button>
        </div>
      </div>
    `;
    document.body.appendChild(banner);

    banner.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cookie]');
      if (!btn) return;
      try { localStorage.setItem(COOKIE_KEY, btn.dataset.cookie); } catch {}
      banner.classList.add('is-leaving');
      setTimeout(() => banner.remove(), 280);
    });
  }

  /* === NEWSLETTER form (apenas demo), pega submit, mostra toast, persiste no localStorage. */
  document.addEventListener('submit', (e) => {
    const form = e.target.closest('form[data-newsletter]');
    if (!form) return;
    e.preventDefault();
    const input = form.querySelector('input[type="email"]');
    if (!input || !input.value) return;
    try { localStorage.setItem('ipemercado:newsletter', input.value); } catch {}
    input.value = '';
    if (window.IpeUI && window.IpeUI.toast) {
      window.IpeUI.toast({
        title: 'Tá dentro! ✨',
        msg: 'A gente vai te avisar dos achadinhos antes de todo mundo.',
        type: 'success',
        timeout: 3000,
      });
    }
  });

  /* === EASTER EGG (Konami code → mensagem brasileira) ===
   * ↑ ↑ ↓ ↓ ← → ← → B A, confeti de bandeiras + toast brasileiro */
  const KONAMI = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
  let konamiBuffer = [];

  window.addEventListener('keydown', (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    konamiBuffer.push(key);
    if (konamiBuffer.length > KONAMI.length) konamiBuffer.shift();
    if (konamiBuffer.join(',') === KONAMI.join(',')) {
      konamiBuffer = [];
      triggerEasterEgg();
    }
  });

  function triggerEasterEgg() {
    /* Tenta usar o toast se disponível */
    if (window.IpeUI && window.IpeUI.toast) {
      window.IpeUI.toast({
        title: '🇧🇷 Você achou.',
        msg: 'A gente fez esse aqui com carinho. Valeu por reparar.',
        timeout: 5000,
      });
    }
    /* Mini-confeti: 30 bandeiras brasileiras caindo */
    const emojis = ['🇧🇷','✨','🌻','💛','💚','💙'];
    for (let i = 0; i < 30; i++) {
      const el = document.createElement('span');
      el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      el.className = 'konami-flake';
      el.style.left = Math.random() * 100 + 'vw';
      el.style.animationDelay = Math.random() * 0.8 + 's';
      el.style.animationDuration = (2.4 + Math.random() * 2) + 's';
      el.style.fontSize = (16 + Math.random() * 18) + 'px';
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 5000);
    }
  }
})();
