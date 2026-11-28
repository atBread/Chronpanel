/* =========================================================
   深浅色切换
   ========================================================= */
(function initThemeToggle() {
  const btn = document.getElementById('themeToggleBtn');
  const seg = document.getElementById('themeSegmented');
  const root = document.documentElement;
  const THEME_KEY = 'exam-clock-theme';

  function applyTheme(theme) {
    root.classList.remove('mdui-theme-auto', 'mdui-theme-light', 'mdui-theme-dark');
    if (theme === 'light' || theme === 'dark') {
      root.classList.add('mdui-theme-' + theme);
      btn.setAttribute('icon', theme === 'dark' ? 'light_mode' : 'dark_mode');
    } else {
      root.classList.add('mdui-theme-auto');
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      btn.setAttribute('icon', prefersDark ? 'light_mode' : 'dark_mode');
    }
    // 同步分段按钮选中态（避免与 change 事件互相触发）
    if (seg && seg.value !== theme) seg.value = theme;
  }

  function getSaved() {
    try { return localStorage.getItem(THEME_KEY) || 'auto'; } catch { return 'auto'; }
  }

  function saveTheme(theme) {
    try { localStorage.setItem(THEME_KEY, theme); } catch {}
    applyTheme(theme);
  }

  applyTheme(getSaved());

  // 右上角按钮：循环切换（保持原有行为）
  btn.addEventListener('click', () => {
    const cur = getSaved();
    let next;
    if (cur === 'auto') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      next = prefersDark ? 'light' : 'dark';
    } else if (cur === 'dark') {
      next = 'light';
    } else {
      next = 'dark';
    }
    saveTheme(next);
  });

  // 设置页分段按钮：直接选择
  if (seg) {
    seg.addEventListener('change', (e) => {
      const val = e.target.value;
      if (val === 'auto' || val === 'light' || val === 'dark') saveTheme(val);
    });
  }

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (getSaved() === 'auto') applyTheme('auto');
  });
})();
