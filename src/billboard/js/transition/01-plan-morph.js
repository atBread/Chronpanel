
/* =========================================================
   一镜到底：计划管理页（可中断）
   ========================================================= */
(function initMorph() {
  const openBtn = document.getElementById('openPlanBtn');
  const closeBtn = document.getElementById('planCloseBtn');
  const overlay = document.getElementById('planPageOverlay');
  const content = overlay.querySelector('.plan-page-content');
  const morphLayer = document.getElementById('morphLayer');

  if (!openBtn || !overlay) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DURATION = prefersReducedMotion ? 0 : 360;
  const RADIUS_TAIL = prefersReducedMotion ? 0 : 150;
  const RADIUS_DELAY = prefersReducedMotion ? 0 : 60;
  const RADIUS_HOLD = prefersReducedMotion ? 0 : 30;
  const RADIUS_LEAD = prefersReducedMotion ? 0 : 50;
  const RIPPLE_WAIT = prefersReducedMotion ? 0 : 50;
  const FADE = prefersReducedMotion ? 0 : 50;
  const EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const FALLBACK_COLOR = '#006463';

  let morphState = 'idle';
  let animToken = 0;
  let radiusTimer = null;

  /* 滚动锁定：防止计划页滑动穿透到底层 */
  let savedHtmlOverflow = '';
  let savedBodyOverflow = '';
  function lockBodyScroll() {
    savedHtmlOverflow = document.documentElement.style.overflow;
    savedBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
  }
  function unlockBodyScroll() {
    document.documentElement.style.overflow = savedHtmlOverflow;
    document.body.style.overflow = savedBodyOverflow;
  }

  function getButtonColor() {
    const cs = getComputedStyle(openBtn);
    let bg = cs.backgroundColor;
    if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') {
      const primary = getComputedStyle(document.body).getPropertyValue('--mdui-color-primary').trim();
      bg = primary ? (primary.startsWith('rgb') ? primary : `rgb(${primary})`) : FALLBACK_COLOR;
    }
    return bg;
  }
  function getSurfaceColor() {
    const raw = getComputedStyle(document.body).getPropertyValue('--mdui-color-surface').trim();
    if (!raw) return '#ffffff';
    return raw.startsWith('rgb') ? raw : `rgb(${raw})`;
  }
  function getButtonRadius(rect) {
    const cs = getComputedStyle(openBtn);
    const m = (cs.borderRadius || '0px').match(/([\d.]+)px/);
    let rpx = m ? parseFloat(m[1]) : 0;
    const maxR = Math.min(rect.width, rect.height) / 2;
    if (rpx > maxR) rpx = maxR;
    return rpx + 'px';
  }

  function setRect(el, rect, radius) {
    el.style.left = rect.left + 'px';
    el.style.top = rect.top + 'px';
    el.style.width = rect.width + 'px';
    el.style.height = rect.height + 'px';
    el.style.borderRadius = radius;
  }
  function sizeTransition() {
    return [
      `left ${DURATION}ms ${EASING}`, `top ${DURATION}ms ${EASING}`,
      `width ${DURATION}ms ${EASING}`, `height ${DURATION}ms ${EASING}`
    ].join(', ');
  }
  function radiusTransition(delay) { return `border-radius ${RADIUS_TAIL}ms ${EASING} ${delay}ms`; }
  function clearRadiusTimer() { if (radiusTimer) { clearTimeout(radiusTimer); radiusTimer = null; } }

  function currentMorphRect() {
    const r = morphLayer.getBoundingClientRect();
    const radius = parseFloat(getComputedStyle(morphLayer).borderRadius) || 0;
    return { left: r.left, top: r.top, width: r.width, height: r.height, radius: radius + 'px' };
  }

  function waitSize(el) {
    return new Promise((resolve) => {
      if (DURATION === 0) { resolve(); return; }
      let done = false;
      const finish = () => { if (done) return; done = true; el.removeEventListener('transitionend', handler); resolve(); };
      const handler = (e) => { if (e.target === el && e.propertyName === 'width') finish(); };
      el.addEventListener('transitionend', handler);
      setTimeout(finish, DURATION + 100);
    });
  }

  async function openAnim() {
    const token = ++animToken;
    morphState = 'opening';
    clearRadiusTimer();

    const rect = openBtn.getBoundingClientRect();
    const bg = getButtonColor();
    const surface = getSurfaceColor();
    const radius = getButtonRadius(rect);
    const el = morphLayer;

    el.style.transition = 'none';
    el.style.display = 'block';
    el.style.background = bg;
    el.style.opacity = '0';
    setRect(el, rect, radius);
    void el.offsetWidth;

    await new Promise((r) => setTimeout(r, RIPPLE_WAIT));
    if (token !== animToken) return;

    el.classList.add('visible');
    el.style.transition = `opacity ${FADE}ms ease`;
    el.style.opacity = '1';
    await new Promise((r) => setTimeout(r, FADE));
    if (token !== animToken) return;

    el.style.transition = sizeTransition() + ', ' + radiusTransition(RADIUS_DELAY) + `, background-color ${DURATION}ms ${EASING}`;
    requestAnimationFrame(() => {
      if (token !== animToken) return;
      el.style.left = '0px';
      el.style.top = '0px';
      el.style.width = window.innerWidth + 'px';
      el.style.height = window.innerHeight + 'px';
      el.style.borderRadius = RADIUS_HOLD + 'px';
      el.style.background = surface;
    });

    radiusTimer = setTimeout(() => {
      if (token !== animToken) return;
      el.style.transition = radiusTransition(0);
      el.style.borderRadius = '0px';
    }, DURATION - RADIUS_LEAD);

    await waitSize(el);
    if (token !== animToken) return;

    morphState = 'open';
    document.body.classList.add('font-page-open');
    lockBodyScroll();
    overlay.classList.add('active');
    overlay.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => { if (token === animToken) overlay.classList.add('content-in'); });

    el.style.transition = 'opacity 150ms ease';
    el.style.opacity = '0';
    setTimeout(() => {
      if (token !== animToken) return;
      el.style.display = 'none';
      el.classList.remove('visible');
    }, 170);
  }

  async function closeAnim(fromInterrupt = false) {
    const token = ++animToken;
    morphState = 'closing';
    clearRadiusTimer();
    document.body.classList.remove('font-page-open');
    unlockBodyScroll();

    overlay.classList.remove('content-in');
    overlay.classList.remove('active');
    overlay.setAttribute('aria-hidden', 'true');

    const rect = openBtn.getBoundingClientRect();
    const bg = getButtonColor();
    const surface = getSurfaceColor();
    const radius = getButtonRadius(rect);
    const el = morphLayer;

    el.style.transition = 'none';
    el.style.display = 'block';
    el.style.opacity = '1';

    if (fromInterrupt) {
      const cur = currentMorphRect();
      el.style.background = getComputedStyle(el).backgroundColor;
      setRect(el, cur, cur.radius);
    } else {
      el.style.background = surface;
      el.style.left = '0px';
      el.style.top = '0px';
      el.style.width = window.innerWidth + 'px';
      el.style.height = window.innerHeight + 'px';
      el.style.borderRadius = '0px';
    }
    void el.offsetWidth;

    el.classList.add('visible');
    el.style.transition = sizeTransition() + ', ' + radiusTransition(RADIUS_DELAY)
      + `, background-color ${DURATION * 2}ms ${EASING}`;
    requestAnimationFrame(() => {
      if (token !== animToken) return;
      el.style.left = rect.left + 'px';
      el.style.top = rect.top + 'px';
      el.style.width = rect.width + 'px';
      el.style.height = rect.height + 'px';
      el.style.borderRadius = radius;
      el.style.background = bg;
    });

    await waitSize(el);
    if (token !== animToken) return;

    await new Promise((r) => setTimeout(r, Math.round(DURATION * 0.35)));
    if (token !== animToken) return;

    el.style.transition = 'opacity 120ms ease';
    el.style.opacity = '0';
    await new Promise((r) => setTimeout(r, 130));
    if (token !== animToken) return;

    el.style.display = 'none';
    el.style.transition = '';
    el.classList.remove('visible');
    morphState = 'idle';
  }

  function cancelAnim() {
    animToken++;
    morphState = 'idle';
    clearRadiusTimer();
    document.body.classList.remove('font-page-open');
    unlockBodyScroll();
    const el = morphLayer;
    el.style.transition = 'opacity 80ms ease';
    el.style.opacity = '0';
    setTimeout(() => {
      el.style.display = 'none';
      el.classList.remove('visible');
    }, 100);
  }

  function interrupt() {
    if (morphState === 'opening') {
      const btnRect = openBtn.getBoundingClientRect();
      const layerRect = morphLayer.getBoundingClientRect();
      const notExpanded =
        Math.abs(layerRect.width  - btnRect.width)  < 5 &&
        Math.abs(layerRect.height - btnRect.height) < 5;
      if (notExpanded) cancelAnim();
      else closeAnim(true);
    } else if (morphState === 'closing') {
      openAnim();
    }
  }

  openBtn.addEventListener('click', () => {
    if (morphState === 'opening' || morphState === 'closing') interrupt();
    else if (morphState === 'idle') openAnim();
  });
  closeBtn.addEventListener('click', () => {
    if (morphState === 'open') closeAnim();
    else if (morphState === 'opening') closeAnim(true);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && morphState === 'open') closeAnim();
  });

})();
