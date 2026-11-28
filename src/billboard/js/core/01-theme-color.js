/* =========================================================
   动态主题配色
   基于 mdui.setColorScheme(种子色) 自动生成整套浅色/深色配色。
   默认种子色 #006463，用户可在设置页选择并持久化。
   ========================================================= */
(function initColorScheme() {
  const COLOR_KEY = 'exam-clock-color';
  const DEFAULT_COLOR = '#006463';
  const HEX_RE = /^#[0-9a-fA-F]{6}$/;

  function normalize(c) {
    if (typeof c !== 'string') return DEFAULT_COLOR;
    const s = c.trim();
    return HEX_RE.test(s) ? s.toLowerCase() : DEFAULT_COLOR;
  }
  function getSaved() {
    try { return normalize(localStorage.getItem(COLOR_KEY) || DEFAULT_COLOR); }
    catch { return DEFAULT_COLOR; }
  }
  function applyColor(color) {
    const c = normalize(color);
    if (window.mdui && typeof mdui.setColorScheme === 'function') {
      mdui.setColorScheme(c);
    }
    return c;
  }
  function saveColor(color) {
    const c = normalize(color);
    try { localStorage.setItem(COLOR_KEY, c); } catch {}
    applyColor(c);
    syncColorUI(c);
    return c;
  }

  const swatches = Array.from(document.querySelectorAll('#colorSwatches .color-swatch'));
  const colorInput = document.getElementById('customColorInput');
  const colorValue = document.getElementById('customColorValue');

  function syncColorUI(c) {
    swatches.forEach(s => s.classList.toggle('selected', s.dataset.color.toLowerCase() === c));
    if (colorInput && colorInput.value.toLowerCase() !== c) colorInput.value = c;
    if (colorValue) colorValue.textContent = c;
  }

  // 初始应用：优先用户保存色，否则默认 #006463
  const initial = getSaved();
  applyColor(initial);
  // 等 DOM 就绪后同步选择器状态（脚本在 body 末尾，元素已存在）
  syncColorUI(initial);

  swatches.forEach(s => {
    s.addEventListener('click', () => saveColor(s.dataset.color));
  });
  if (colorInput) {
    // input 事件实时预览；change 事件在选色结束时持久化
    colorInput.addEventListener('input', (e) => {
      const c = normalize(e.target.value);
      applyColor(c);
      if (colorValue) colorValue.textContent = c;
      swatches.forEach(s => s.classList.toggle('selected', s.dataset.color.toLowerCase() === c));
    });
    colorInput.addEventListener('change', (e) => saveColor(e.target.value));
  }

  // 暴露给外部（如需程序化改色）
  window.setExamColorScheme = saveColor;
})();

