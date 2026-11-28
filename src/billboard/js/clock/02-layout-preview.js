
/* =========================================================
   横屏首页尺寸调节 + 拖动预览浮层
   - 仅影响横屏首页大框，竖屏宽度保持不变
   - 弹出/淡出效果移植自 prompt.html 的 .home-preview-float
   ========================================================= */
(function initLayoutSettings() {
  const KEY = 'home-landscape-size';
  const DEFAULTS = { width: 1120, height: 560 };
  const MIN = { width: 700, height: 420 };
  const MAX = { width: 1600, height: 1000 };
  const wSlider = document.getElementById('homeWidthSlider');
  const hSlider = document.getElementById('homeHeightSlider');
  const wValue = document.getElementById('homeWidthValue');
  const hValue = document.getElementById('homeHeightValue');
  const float = document.getElementById('layoutPreviewFloat');
  const previewBody = document.getElementById('layoutPreviewBody');
  const homeCard = document.querySelector('.home-card');
  if (!wSlider || !hSlider || !float || !previewBody || !homeCard) return;

  let values = { ...DEFAULTS };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && Number.isFinite(saved.width) && Number.isFinite(saved.height)) {
      values = {
        width: Math.min(MAX.width, Math.max(MIN.width, saved.width)),
        height: Math.min(MAX.height, Math.max(MIN.height, saved.height)),
      };
    }
  } catch {}

  let hideTimer = null;
  let visible = false;
  let clone = null;

  function apply(persist) {
    const root = document.documentElement;
    root.style.setProperty('--home-landscape-width', values.width + 'px');
    root.style.setProperty('--home-landscape-height', values.height + 'px');
    wSlider.value = values.width;
    hSlider.value = values.height;
    if (wValue) wValue.textContent = values.width + ' px';
    if (hValue) hValue.textContent = values.height + ' px';
    if (clone) {
      clone.style.width = values.width + 'px';
      clone.style.minHeight = values.height + 'px';
    }
    if (persist) {
      try { localStorage.setItem(KEY, JSON.stringify(values)); } catch {}
    }
  }

  function showPreview(duration = 900) {
    clearTimeout(hideTimer);
    hideTimer = null;
    if (!visible) {
      visible = true;
      if (!clone) {
        clone = homeCard.cloneNode(true);
        clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
        previewBody.appendChild(clone);
      }
      clone.style.width = values.width + 'px';
      clone.style.minHeight = values.height + 'px';
      float.classList.add('show');
      float.setAttribute('aria-hidden', 'false');
    }
    hideTimer = setTimeout(hidePreview, duration);
  }

  function hidePreview() {
    clearTimeout(hideTimer);
    hideTimer = null;
    if (!visible) return;
    visible = false;
    float.classList.remove('show');
    float.setAttribute('aria-hidden', 'true');
  }

  function onSlide(which) {
    const el = which === 'width' ? wSlider : hSlider;
    const n = Number(el.value);
    if (!Number.isFinite(n)) return;
    values[which] = n;
    apply(true);
    showPreview(900);
  }

  // 与 prompt.html 一致：input 期间持续显示，松手/change 后再短暂淡出
  ['input', 'change', 'pointerup', 'pointercancel'].forEach(evt => {
    wSlider.addEventListener(evt, () => onSlide('width'));
    hSlider.addEventListener(evt, () => onSlide('height'));
  });

  apply(false);
})();
