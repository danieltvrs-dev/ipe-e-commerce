/* IpêMercado, hero-slider.js (simples e robusto)
 * Auto-advance a cada 6s, sem pausa por hover. Clica nos dots/setas pra navegar manualmente.
 */

(function () {
  const root = document.getElementById('heroSlider');
  if (!root) return;

  const slides = Array.from(root.querySelectorAll('.hero-slide'));
  const dots = Array.from(root.querySelectorAll('.hero-dot'));
  const idxEl = document.getElementById('heroIdx');
  const totalEl = document.getElementById('heroTotal');
  const prevBtn = document.getElementById('heroPrev');
  const nextBtn = document.getElementById('heroNext');

  if (slides.length === 0) return;

  const DURATION = 6000;
  let idx = 0;
  let timerId = null;

  function pad(n) { return String(n).padStart(2, '0'); }

  if (totalEl) totalEl.textContent = pad(slides.length);

  function show(i) {
    const n = slides.length;
    idx = ((i % n) + n) % n;

    /* Atualiza is-active em slides */
    slides.forEach((slide, k) => {
      const active = k === idx;
      slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', String(!active));
    });

    /* Atualiza is-active + reseta animação de progresso nos dots */
    dots.forEach((dot, k) => {
      const active = k === idx;
      dot.classList.toggle('is-active', active);
      dot.classList.remove('is-progress');
      if (active) {
        void dot.offsetHeight; /* force reflow pra reiniciar a animação */
        dot.classList.add('is-progress');
      }
    });

    if (idxEl) idxEl.textContent = pad(idx + 1);

    /* Re-trigger animações de entrada no slide ativo */
    const activeSlide = slides[idx];
    if (activeSlide) {
      const targets = activeSlide.querySelectorAll(
        '.hero-slide-title .row > span, .hero-slide-sub, .hero-slide-cta'
      );
      targets.forEach((el) => {
        el.style.animation = 'none';
        void el.offsetHeight;
        el.style.animation = '';
      });
    }

    /* Reseta o timer pro próximo slide */
    if (timerId) clearTimeout(timerId);
    timerId = setTimeout(() => show(idx + 1), DURATION);
  }

  /* Boot, mostra slide 0 e arma o timer */
  show(0);

  /* Cliques nos dots e setas */
  dots.forEach((d, i) => d.addEventListener('click', () => show(i)));
  if (prevBtn) prevBtn.addEventListener('click', () => show(idx - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => show(idx + 1));

  /* Teclado: setas esquerda/direita quando o slider tem foco */
  root.tabIndex = -1;
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft')  { show(idx - 1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { show(idx + 1); e.preventDefault(); }
  });

  /* Swipe touch */
  let touchStartX = 0;
  root.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });
  root.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].screenX - touchStartX;
    if (Math.abs(dx) > 50) {
      show(dx > 0 ? idx - 1 : idx + 1);
    }
  }, { passive: true });
})();
