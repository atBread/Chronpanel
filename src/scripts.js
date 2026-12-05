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

/* =========================================================
   全屏切换（顶栏按钮 + 大时钟界面按钮共用）
   - 进入/退出整个文档的全屏；两个按钮图标随状态同步
   - file:// 直接打开时同样可用；不支持或被拒时用 snackbar 提示
   ========================================================= */
(function initFullscreen() {
  const buttons = [
    document.getElementById('fullscreenBtn'),
    document.getElementById('focusFullscreenBtn')
  ].filter(Boolean);
  if (!buttons.length) return;

  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function syncIcons() {
    const on = isFullscreen();
    buttons.forEach(b => {
      b.setAttribute('icon', on ? 'fullscreen_exit' : 'fullscreen');
      b.setAttribute('title', on ? '退出全屏' : '全屏');
    });
  }

  function toggleFullscreen() {
    try {
      if (isFullscreen()) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        const p = exit && exit.call(document);
        if (p && p.catch) p.catch(() => {});
      } else {
        const el = document.documentElement;
        const req = el.requestFullscreen || el.webkitRequestFullscreen;
        if (!req) {
          if (window.mdui && mdui.snackbar) mdui.snackbar({ message: '当前环境不支持全屏' });
          return;
        }
        const p = req.call(el);
        if (p && p.catch) p.catch(() => {
          if (window.mdui && mdui.snackbar) mdui.snackbar({ message: '全屏请求被拒绝' });
        });
      }
    } catch (_) {}
  }

  buttons.forEach(b => b.addEventListener('click', toggleFullscreen));
  document.addEventListener('fullscreenchange', syncIcons);
  document.addEventListener('webkitfullscreenchange', syncIcons);
  syncIcons();
})();

/* =========================================================
   时钟样式（Material-You 样式 / 标准样式）
   - 设置页分段按钮切换，默认标准样式，localStorage 持久化
   - 首页与大时间界面（焦点时钟视图）同步展示同一种样式
   - Material-You：花瓣 + CSS 指针；标准样式：SVG 表盘 + 刻度/数字/指针
   ========================================================= */
(function initClockStyle() {
  const KEY = 'clock-style';
  const DEFAULT = 'standard';
  const seg = document.getElementById('clockStyleSegmented');
  const homeAnalog = document.getElementById('analogClock');
  const homeStandard = document.getElementById('standardClock');
  if (!seg || !homeAnalog || !homeStandard) return;

  const pad2 = n => String(n).padStart(2, '0');

  // 标准样式：生成 60 格刻度与 12 个数字（先初始化首页，再克隆到焦点视图）
  function initFace(svg) {
    const ticks = svg.querySelector('.clock-ticks');
    const numbers = svg.querySelector('.clock-numbers');
    if (ticks && !ticks.childNodes.length) {
      for (let i = 0; i < 60; i++) {
        const angle = i * 6 * Math.PI / 180;
        const major = i % 5 === 0;
        const outer = 174;
        const inner = major ? 153 : 166;
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', 200 + Math.sin(angle) * inner);
        line.setAttribute('y1', 200 - Math.cos(angle) * inner);
        line.setAttribute('x2', 200 + Math.sin(angle) * outer);
        line.setAttribute('y2', 200 - Math.cos(angle) * outer);
        line.setAttribute('class', 'clock-tick' + (major ? ' major' : ''));
        ticks.appendChild(line);
      }
    }
    if (numbers && !numbers.childNodes.length) {
      for (let n = 1; n <= 12; n++) {
        const angle = n * 30 * Math.PI / 180;
        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', 200 + Math.sin(angle) * 132);
        text.setAttribute('y', 200 - Math.cos(angle) * 132);
        text.setAttribute('class', 'clock-number');
        text.textContent = n;
        numbers.appendChild(text);
      }
    }
  }
  document.querySelectorAll('.round-clock').forEach(initFace);

  // 两种时钟各克隆一份到焦点视图，由样式切换决定显示哪一个（去掉重复 id）
  const focusClockView = document.getElementById('focusClockView');
  if (focusClockView) {
    [[homeAnalog, 'analog-clock'], [homeStandard, 'round-clock-wrap']].forEach(([src, cls]) => {
      if (focusClockView.querySelector('.' + cls)) return;
      const clone = src.cloneNode(true);
      clone.removeAttribute('id');
      clone.setAttribute('aria-hidden', 'true');
      clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
      focusClockView.insertBefore(clone, focusClockView.firstChild);
    });
  }

  // Material-You 指针实例
  const analog = Array.from(document.querySelectorAll('.analog-clock')).map(root => ({
    root,
    hour: root.querySelector('.ac-hour'),
    minute: root.querySelector('.ac-minute'),
    second: root.querySelector('.ac-second'),
  })).filter(c => c.hour && c.minute && c.second);
  // 标准样式指针与日期实例
  const standard = Array.from(document.querySelectorAll('.round-clock-wrap')).map(root => ({
    root,
    hour: root.querySelector('.clock-hour'),
    minute: root.querySelector('.clock-minute'),
    second: root.querySelector('.clock-second'),
    date: root.querySelector('.clock-date'),
  })).filter(c => c.hour && c.minute && c.second && c.date);

  let timerId = null;
  let baseTime = null;            // Material-You 基准时刻（连续累计角度用）
  let baseSec = 0, baseMin = 0, baseHour = 0;
  let rafId = null;               // 标准样式平滑秒针动画

  function tickAnalog() {
    const now = new Date();
    // 首次（或重新启用）时记录基准角度，之后按真实经过时间连续累加，
    // 跨 59→0 秒/59→0 分/12→1 时都不会逆时针跳回，而是继续顺时针转。
    if (baseTime === null) {
      baseTime = now.getTime();
      const s = now.getSeconds();
      const m = now.getMinutes();
      const h = now.getHours();
      baseSec = s * 6;                    // 6°/秒
      baseMin = m * 6 + s / 10;           // 6°/分 + 秒微调
      baseHour = (h % 12) * 30 + m / 2;   // 30°/时 + 分微调
    }
    const elapsed = (now.getTime() - baseTime) / 1000;
    const secDeg = baseSec + Math.floor(elapsed) * 6;  // 秒针：每秒递进一格(6°)
    const minDeg = baseMin + elapsed * 0.1;            // 分针：0.1°/秒(=6°/分)
    const hourDeg = baseHour + elapsed / 120;          // 时针：1/120°/秒(=30°/时)
    analog.forEach(c => {
      c.second.style.transform = 'rotate(' + secDeg + 'deg)';
      c.minute.style.transform = 'rotate(' + minDeg + 'deg)';
      c.hour.style.transform = 'rotate(' + hourDeg + 'deg)';
    });
  }

  function startAnalog() {
    if (timerId) return;
    analog.forEach(c => {
      c.hour.style.transition = 'transform 1.5s';
      c.minute.style.transition = 'transform 1.5s';
      c.second.style.transition = 'transform 1s';
    });
    baseTime = null;   // 重新启用时以当前时刻为基准
    tickAnalog();
    timerId = setInterval(tickAnalog, 500);
  }
  function stopAnalog() {
    if (timerId) { clearInterval(timerId); timerId = null; }
  }

  function tickStandard() {
    const now = new Date();
    const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
    const minutes = now.getMinutes() + seconds / 60;
    const hours = (now.getHours() % 12) + minutes / 60;
    const dateText = now.getFullYear() + '/' + pad2(now.getMonth() + 1) + '/' + pad2(now.getDate())
      + ' ' + ['日', '一', '二', '三', '四', '五', '六'][now.getDay()];
    standard.forEach(c => {
      c.hour.setAttribute('transform', 'rotate(' + (hours * 30) + ' 200 200)');
      c.minute.setAttribute('transform', 'rotate(' + (minutes * 6) + ' 200 200)');
      c.second.setAttribute('transform', 'rotate(' + (seconds * 6) + ' 200 200)');
      c.date.textContent = dateText;
    });
  }
  function loopStandard() {
    tickStandard();
    rafId = requestAnimationFrame(loopStandard);
  }
  function startStandard() {
    if (rafId !== null) return;
    tickStandard();
    rafId = requestAnimationFrame(loopStandard);
  }
  function stopStandard() {
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
  }

  function getStyle() {
    try { return localStorage.getItem(KEY) === 'materialyou' ? 'materialyou' : DEFAULT; }
    catch { return DEFAULT; }
  }

  function apply(style) {
    const isStandard = style === DEFAULT;
    analog.forEach(c => {
      c.root.classList.toggle('enabled', !isStandard);
      c.root.setAttribute('aria-hidden', isStandard ? 'true' : 'false');
    });
    standard.forEach(c => {
      c.root.classList.toggle('enabled', isStandard);
      c.root.setAttribute('aria-hidden', isStandard ? 'false' : 'true');
    });
    if (seg.value !== style) seg.value = style;
    if (isStandard) { stopAnalog(); startStandard(); }
    else { stopStandard(); startAnalog(); }
  }

  apply(getStyle());

  seg.addEventListener('change', (e) => {
    const style = e.target.value;
    if (style !== 'standard' && style !== 'materialyou') return;
    try { localStorage.setItem(KEY, style); } catch {}
    apply(style);
  });
})();

/* =========================================================
   横屏首页尺寸调节 + 拖动预览浮层
   - 仅影响横屏首页大框，竖屏宽度保持不变
   - 弹出/淡出效果移植自 prompt.html 的 .home-preview-float
   ========================================================= */
(function initLayoutSettings() {
  const KEY = 'home-landscape-size';
  const DEFAULTS = { width: 1120, height: 560, scale: 100 };
  const MIN = { width: 700, height: 420, scale: 50 };
  const MAX = { width: 1600, height: 1000, scale: 200 };
  const wSlider = document.getElementById('homeWidthSlider');
  const hSlider = document.getElementById('homeHeightSlider');
  const sSlider = document.getElementById('homeClockScaleSlider');
  const wValue = document.getElementById('homeWidthValue');
  const hValue = document.getElementById('homeHeightValue');
  const sValue = document.getElementById('homeClockScaleValue');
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
        scale: Number.isFinite(saved.scale)
          ? Math.min(MAX.scale, Math.max(MIN.scale, saved.scale))
          : DEFAULTS.scale,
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
    root.style.setProperty('--home-clock-scale', String(values.scale / 100));
    wSlider.value = values.width;
    hSlider.value = values.height;
    if (sSlider) sSlider.value = values.scale;
    if (wValue) wValue.textContent = values.width + ' px';
    if (hValue) hValue.textContent = values.height + ' px';
    if (sValue) sValue.textContent = values.scale + '%';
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
      /* 每次弹出都重新克隆，避免切换看板模式后仍显示旧模式的文案与时间 */
      if (clone) clone.remove();
      clone = homeCard.cloneNode(true);
      clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
      previewBody.appendChild(clone);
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
    const el = which === 'width' ? wSlider : (which === 'height' ? hSlider : sSlider);
    if (!el) return;
    const n = Number(el.value);
    if (!Number.isFinite(n)) return;
    values[which] = Math.min(MAX[which], Math.max(MIN[which], n));
    apply(true);
    showPreview(900);
  }

  // 与 prompt.html 一致：input 期间持续显示，松手/change 后再短暂淡出
  ['input', 'change', 'pointerup', 'pointercancel'].forEach(evt => {
    wSlider.addEventListener(evt, () => onSlide('width'));
    hSlider.addEventListener(evt, () => onSlide('height'));
    if (sSlider) sSlider.addEventListener(evt, () => onSlide('scale'));
  });

  apply(false);
})();

/* =========================================================
   考试数据逻辑
   ========================================================= */
const KEY = 'exam_schedule_v2';

function pad(n) { return String(n).padStart(2, '0'); }

function getExams() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; }
  catch { return []; }
}
function saveExams(list) {
  localStorage.setItem(KEY, JSON.stringify(list));
}

function fmtDT(iso) {
  const d = new Date(iso);
  return d.getFullYear() + '/' + pad(d.getMonth()+1) + '/' + pad(d.getDate())
    + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

function escapeHtml(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

function getPhase(startMs, endMs, now) {
  if (now < startMs) return 'waiting';
  if (now < endMs) return 'running';
  return 'ended';
}

function diffParts(absDiff) {
  let d = Math.max(0, absDiff);
  const days = Math.floor(d / 86400000); d -= days * 86400000;
  const hrs  = Math.floor(d / 3600000);  d -= hrs  * 3600000;
  const mins = Math.floor(d / 60000);    d -= mins * 60000;
  const secs = Math.floor(d / 1000);
  return { days, hrs, mins, secs };
}

/* 考试时间进度：已进行时间 / 考试总时长，返回 0~1。
   waiting=0，running 按实际比例，ended=1；无考试或时长非法返回 0。 */
function examProgress(target, now) {
  if (!target) return 0;
  const total = target.endMs - target.startMs;
  if (!isFinite(total) || total <= 0) return 0;
  const phase = getPhase(target.startMs, target.endMs, now);
  if (phase === 'waiting') return 0;
  if (phase === 'ended') return 1;
  const ratio = (now - target.startMs) / total;
  return Math.min(1, Math.max(0, ratio));
}

/* 同步进度条的值与百分比文字。始终写入数值，避免进入不确定动画态。 */
function setExamProgress(barId, textId, target, now) {
  const bar = document.getElementById(barId);
  const text = document.getElementById(textId);
  const ratio = examProgress(target, now);
  if (bar) bar.value = ratio;
  if (text) text.textContent = Math.round(ratio * 100) + '%';
}

function getActiveExam(now) {
  const exams = getExams()
    .map(ex => ({ ...ex, startMs: new Date(ex.start).getTime(), endMs: new Date(ex.end).getTime() }))
    .sort((a, b) => a.startMs - b.startMs);
  for (const ex of exams) {
    if (getPhase(ex.startMs, ex.endMs, now) !== 'ended') return ex;
  }
  return null;
}

/* =========================================================
   渲染主页时钟 + 倒计时
   ========================================================= */
function updateClock() {
  const now = new Date();
  const nowTimeEl = document.getElementById('nowTime');
  if (nowTimeEl) nowTimeEl.textContent =
    pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
}

function renderMain(exams, now) {
  const mainName  = document.getElementById('mainName');
  const mainLabel = document.getElementById('mainLabel');
  const status    = document.getElementById('status');
  const cdA = document.getElementById('cdA');
  const cdB = document.getElementById('cdB');
  const cdC = document.getElementById('cdC');
  const cdD = document.getElementById('cdD');
  const cdAT = document.getElementById('cdAT');
  const cdBT = document.getElementById('cdBT');
  const cdCT = document.getElementById('cdCT');
  const cdDT = document.getElementById('cdDT');
  if (!mainName) return;

  let target = null;
  for (const ex of exams) {
    if (getPhase(ex.startMs, ex.endMs, now) !== 'ended') { target = ex; break; }
  }

  if (!target) {
    mainName.textContent = '暂无考试安排';
    mainName.className = 'main-name waiting';
    mainLabel.textContent = '当前状态';
    status.textContent = '请添加考试';
    status.className = 'status';
    cdA.textContent = '0'; cdB.textContent = '00';
    cdC.textContent = '00'; cdD.textContent = '00';
    cdAT.textContent = '天'; cdBT.textContent = '时';
    cdCT.textContent = '分'; cdDT.textContent = '秒';
    [cdA, cdB, cdC, cdD].forEach(e => e.className = 'cd-num');
    setExamProgress('examProgress', 'examProgressText', null, now);
    return;
  }

  const phase = getPhase(target.startMs, target.endMs, now);
  mainName.textContent = target.name;
  mainName.className = 'main-name ' + phase;

  if (phase === 'waiting') {
    mainLabel.textContent = '距离考试开始';
    const p = diffParts(target.startMs - now);
    cdA.textContent = p.days; cdB.textContent = pad(p.hrs);
    cdC.textContent = pad(p.mins); cdD.textContent = pad(p.secs);
    cdAT.textContent = '天'; cdBT.textContent = '时';
    cdCT.textContent = '分'; cdDT.textContent = '秒';
    const urgent = p.days === 0 && p.hrs === 0 && p.mins < 30;
    [cdA, cdB, cdC, cdD].forEach(e => { e.className = 'cd-num' + (urgent ? ' urgent' : ''); });
    status.textContent = '倒计时中';
    status.className = 'status waiting';
  } else if (phase === 'running') {
    mainLabel.textContent = '距离考试结束';
    const p = diffParts(target.endMs - now);
    cdA.textContent = p.days; cdB.textContent = pad(p.hrs);
    cdC.textContent = pad(p.mins); cdD.textContent = pad(p.secs);
    cdAT.textContent = '天'; cdBT.textContent = '时';
    cdCT.textContent = '分'; cdDT.textContent = '秒';
    const urgent = p.days === 0 && p.hrs === 0 && p.mins < 30;
    [cdA, cdB, cdC, cdD].forEach(e => { e.className = 'cd-num running' + (urgent ? ' urgent' : ''); });
    status.textContent = '考试进行中，剩余时间';
    status.className = 'status running';
  } else {
    mainLabel.textContent = '考试已结束';
    const p = diffParts(target.endMs - target.startMs);
    cdA.textContent = p.days; cdB.textContent = pad(p.hrs);
    cdC.textContent = pad(p.mins); cdD.textContent = pad(p.secs);
    cdAT.textContent = '天'; cdBT.textContent = '时';
    cdCT.textContent = '分'; cdDT.textContent = '秒';
    [cdA, cdB, cdC, cdD].forEach(e => e.className = 'cd-num ended');
    status.textContent = '已结束';
    status.className = 'status ended';
  }
  setExamProgress('examProgress', 'examProgressText', target, now);
}

function renderList(exams, now) {
  const container = document.getElementById('examList');
  if (!container) return;
  if (exams.length === 0) {
    container.innerHTML = '<div class="empty">暂无考试</div>';
    return;
  }
  container.innerHTML = exams.map(ex => {
    const phase = getPhase(ex.startMs, ex.endMs, now);
    let cdText = '';
    let cdCls = '';
    if (phase === 'waiting') {
      const p = diffParts(ex.startMs - now);
      cdText = '剩 ' + (p.days > 0 ? p.days + '天 ' : '') + pad(p.hrs) + ':' + pad(p.mins) + ':' + pad(p.secs);
      cdCls = p.days === 0 && p.hrs === 0 && p.mins < 30 ? 'urgent' : '';
    } else if (phase === 'running') {
      const p = diffParts(ex.endMs - now);
      cdText = '剩余 ' + (p.days > 0 ? p.days + '天 ' : '') + pad(p.hrs) + ':' + pad(p.mins) + ':' + pad(p.secs);
      const urgent = p.days === 0 && p.hrs === 0 && p.mins < 30;
      cdCls = urgent ? 'urgent' : 'running';
    } else {
      cdText = '已结束';
      cdCls = 'ended';
    }
    return `<div class="exam-item ${phase === 'waiting' ? 'active' : ''}">
      <div class="exam-info">
        <div class="exam-name">${escapeHtml(ex.name)}</div>
        <div class="exam-time">${fmtDT(ex.start)} — ${fmtDT(ex.end)}</div>
      </div>
      <div class="exam-cd ${cdCls}">${cdText}</div>
      <mdui-button-icon class="del-btn" data-id="${escapeHtml(String(ex.id))}" icon="delete_outline" title="删除"></mdui-button-icon>
    </div>`;
  }).join('');
}

function render() {
  const now = Date.now();
  const exams = getExams()
    .map(ex => ({ ...ex, startMs: new Date(ex.start).getTime(), endMs: new Date(ex.end).getTime() }))
    .sort((a, b) => a.startMs - b.startMs);
  if (window.chronpanelIsStudyMode && window.chronpanelIsStudyMode()) {
    if (typeof window.chronpanelRenderStudyMain === 'function') window.chronpanelRenderStudyMain(now);
  } else {
    renderMain(exams, now);
  }
  renderList(exams, now);
  if (typeof updateWidgetPreview === 'function') updateWidgetPreview(now);
  if (focusMode.active) renderFocus(now);
}

/* =========================================================
   一镜到底：计划管理页（可中断）
   ========================================================= */
(function initMorph() {
  const examBtn = document.getElementById('openPlanBtn');
  const studyBtn = document.getElementById('openStudyBtn');
  const closeBtn = document.getElementById('planCloseBtn');
  const overlay = document.getElementById('planPageOverlay');
  const content = overlay.querySelector('.plan-page-content');
  const morphLayer = document.getElementById('morphLayer');

  if (!examBtn || !overlay) return;

  /* 一镜到底的起点/终点按钮随当前看板模式走：晚自习用晚自习编辑按钮，
     考试用考试编辑按钮。动画开始时再读取，兼容运行中切换模式。 */
  function morphBtn() {
    const study = !!(window.chronpanelIsStudyMode && window.chronpanelIsStudyMode());
    return (study && studyBtn) ? studyBtn : examBtn;
  }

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
    const cs = getComputedStyle(morphBtn());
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
    const cs = getComputedStyle(morphBtn());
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

    const rect = morphBtn().getBoundingClientRect();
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

    const rect = morphBtn().getBoundingClientRect();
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
    const token = ++animToken;
    morphState = 'idle';
    clearRadiusTimer();
    document.body.classList.remove('font-page-open');
    unlockBodyScroll();
    const el = morphLayer;
    el.style.transition = 'opacity 80ms ease';
    el.style.opacity = '0';
    setTimeout(() => {
      /* 若期间已有新动画启动，旧 timeout 不能把新 layer 隐藏掉 */
      if (token !== animToken) return;
      el.style.display = 'none';
      el.classList.remove('visible');
    }, 100);
  }

  function interrupt() {
    if (morphState === 'opening') {
      const btnRect = morphBtn().getBoundingClientRect();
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

  /* 路由专用的动画入口：apply() 直接调用，避免 .click() 造成二次触发/自中断 */
  window.morphOpen = () => {
    /* opening/open 时重复调用（双击按钮、重复导航）应保持幂等，不能自我打断 */
    if (morphState === 'closing') interrupt();
    else if (morphState === 'idle') openAnim();
  };
  window.morphClose = () => {
    if (morphState === 'open') closeAnim();
    else if (morphState === 'opening') closeAnim(true);
  };

  examBtn.addEventListener('click', () => {
    if (window.chronpanelNavigate) window.chronpanelNavigate('plan');
    else window.morphOpen();
  });
  closeBtn.addEventListener('click', () => {
    if (window.chronpanelNavigate) window.chronpanelNavigate('main');
    else window.morphClose();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && morphState === 'open') {
      if (window.chronpanelNavigate) window.chronpanelNavigate('main');
      else window.morphClose();
    }
  });

})();

/* =========================================================
   焦点放大模式
   ========================================================= */
const focusMode = {
  active: false,
  main: 'clock',
};

const focusOverlay = document.getElementById('focusOverlay');
const focusCloseBtn = document.getElementById('focusCloseBtn');
const focusNavGroup = document.getElementById('focusNavGroup');
const focusHint = document.getElementById('focusHint');
const focusPip = document.getElementById('focusPip');

const focusClockView = document.getElementById('focusClockView');
const focusCdView = document.getElementById('focusCdView');
const focusPipClockView = document.getElementById('focusPipClockView');
const focusPipCdView = document.getElementById('focusPipCdView');

function renderFocus(now) {
  const d = new Date(now);
  /* 晚自习与考试共用同一套大时钟 DOM，只替换文案与数据源 */
  const study = !!(window.chronpanelIsStudyMode && window.chronpanelIsStudyMode());
  const T = study ? {
    emptyName: '暂无晚自习安排', emptyStatus: '请设置晚自习',
    wait: '距离晚自习开始', waitNext: '距离下一节开始',
    run: '距离本节结束', breakRun: '距离课间休息结束',
    runningStatus: '晚自习进行中，剩余时间', breakStatus: '课间休息中',
    ended: '晚自习已结束', pipEmpty: '晚自习倒计时'
  } : {
    emptyName: '暂无考试安排', emptyStatus: '请添加考试',
    wait: '距离考试开始', waitNext: '距离考试开始',
    run: '距离考试结束', breakRun: '距离考试结束',
    runningStatus: '考试进行中，剩余时间', breakStatus: '考试进行中，剩余时间',
    ended: '考试已结束', pipEmpty: '倒计时'
  };
  let studyFirst = false, studyBreak = false;
  if (study && window.chronpanelStudyTarget) {
    const st = window.chronpanelStudyTarget(now);
    studyFirst = !!(st.target && st.target.type === 'period' && st.target.index === 1);
    studyBreak = !!(st.target && st.target.type === 'break');
  }
  document.getElementById('focusClockTime').textContent =
    pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  document.getElementById('focusClockDate').textContent =
    d.getFullYear() + '/' + pad(d.getMonth()+1) + '/' + pad(d.getDate())
    + ' ' + ['周日','周一','周二','周三','周四','周五','周六'][d.getDay()];

  const exam = study
    ? ((window.chronpanelStudyTarget && window.chronpanelStudyTarget(now).target) || null)
    : getActiveExam(now);
  const cdLabel = document.getElementById('focusCdLabel');
  const cdName = document.getElementById('focusCdName');
  const cdA = document.getElementById('focusCdA');
  const cdB = document.getElementById('focusCdB');
  const cdC = document.getElementById('focusCdC');
  const cdD = document.getElementById('focusCdD');
  const cdStatus = document.getElementById('focusStatus');

  if (!exam) {
    cdLabel.textContent = T.pipEmpty;
    cdName.textContent = T.emptyName;
    cdName.className = 'focus-cd-name waiting';
    cdA.textContent = '0'; cdB.textContent = '00';
    cdC.textContent = '00'; cdD.textContent = '00';
    cdStatus.textContent = T.emptyStatus;
    cdStatus.className = 'focus-status';
    [cdA, cdB, cdC, cdD].forEach(e => e.className = 'focus-cd-num');
    setExamProgress('focusProgress', 'focusProgressText', null, now);
  } else {
    const phase = getPhase(exam.startMs, exam.endMs, now);
    cdName.textContent = exam.name;
    cdName.className = 'focus-cd-name ' + phase;

    if (phase === 'waiting') {
      cdLabel.textContent = study ? (studyFirst ? T.wait : T.waitNext) : T.wait;
      const p = diffParts(exam.startMs - now);
      cdA.textContent = p.days; cdB.textContent = pad(p.hrs);
      cdC.textContent = pad(p.mins); cdD.textContent = pad(p.secs);
      const urgent = p.days === 0 && p.hrs === 0 && p.mins < 30;
      [cdA, cdB, cdC, cdD].forEach(e => { e.className = 'focus-cd-num' + (urgent ? ' urgent' : ''); });
      cdStatus.textContent = study ? '晚自习倒计时中' : '倒计时中';
      cdStatus.className = 'focus-status waiting';
    } else if (phase === 'running') {
      cdLabel.textContent = study ? (studyBreak ? T.breakRun : T.run) : T.run;
      const p = diffParts(exam.endMs - now);
      cdA.textContent = p.days; cdB.textContent = pad(p.hrs);
      cdC.textContent = pad(p.mins); cdD.textContent = pad(p.secs);
      const urgent = p.days === 0 && p.hrs === 0 && p.mins < 30;
      [cdA, cdB, cdC, cdD].forEach(e => { e.className = 'focus-cd-num running' + (urgent ? ' urgent' : ''); });
      cdStatus.textContent = study ? (studyBreak ? T.breakStatus : T.runningStatus) : T.runningStatus;
      cdStatus.className = 'focus-status running';
    } else {
      cdLabel.textContent = T.ended;
      const p = diffParts(exam.endMs - exam.startMs);
      cdA.textContent = p.days; cdB.textContent = pad(p.hrs);
      cdC.textContent = pad(p.mins); cdD.textContent = pad(p.secs);
      [cdA, cdB, cdC, cdD].forEach(e => e.className = 'focus-cd-num ended');
      cdStatus.textContent = '已结束';
      cdStatus.className = 'focus-status ended';
    }
    setExamProgress('focusProgress', 'focusProgressText', exam, now);
  }

  const pipClockTime = document.getElementById('focusPipClockTime');
  const pipClockDate = document.getElementById('focusPipClockDate');
  const pipLabel = document.getElementById('focusPipLabel');
  const pipName = document.getElementById('focusPipName');
  const pipCd = document.getElementById('focusPipCd');
  const pipStatus = document.getElementById('focusPipStatus');

  pipClockTime.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  pipClockDate.textContent = d.getFullYear() + '/' + pad(d.getMonth()+1) + '/' + pad(d.getDate());

  if (!exam) {
    pipLabel.textContent = T.pipEmpty;
    pipName.textContent = T.emptyName;
    pipName.className = 'focus-pip-name waiting';
    pipCd.textContent = '--:--:--';
    pipCd.className = 'focus-pip-cd';
    pipStatus.textContent = '';
  } else {
    const phase = getPhase(exam.startMs, exam.endMs, now);
    pipLabel.textContent = T.pipEmpty;
    pipName.textContent = exam.name;
    pipName.className = 'focus-pip-name ' + phase;

    if (phase === 'waiting') {
      const p = diffParts(exam.startMs - now);
      pipCd.textContent = pad(p.days) + '天 ' + pad(p.hrs) + ':' + pad(p.mins) + ':' + pad(p.secs);
      const urgent = p.days === 0 && p.hrs === 0 && p.mins < 30;
      pipCd.className = 'focus-pip-cd' + (urgent ? ' urgent' : '');
      pipStatus.textContent = '倒计时中';
    } else if (phase === 'running') {
      const p = diffParts(exam.endMs - now);
      pipCd.textContent = pad(p.days) + '天 ' + pad(p.hrs) + ':' + pad(p.mins) + ':' + pad(p.secs);
      const urgent = p.days === 0 && p.hrs === 0 && p.mins < 30;
      pipCd.className = 'focus-pip-cd running' + (urgent ? ' urgent' : '');
      pipStatus.textContent = '剩余时间';
    } else {
      const p = diffParts(exam.endMs - exam.startMs);
      pipCd.textContent = pad(p.days) + '天 ' + pad(p.hrs) + ':' + pad(p.mins) + ':' + pad(p.secs);
      pipCd.className = 'focus-pip-cd ended';
      pipStatus.textContent = '已结束';
    }
  }

  if (typeof updateFocusWidgets === 'function') updateFocusWidgets(now);
}

/* 依据当前考试上下文，返回当前科目 / 时间段 / 下一科目 */
function getWidgetContext(now) {
  if (window.chronpanelIsStudyMode && window.chronpanelIsStudyMode()
      && window.chronpanelStudyTarget) {
    const st = window.chronpanelStudyTarget(now);
    const current = st.target;
    const next = current ? (st.segments.find(s => s.startMs >= current.endMs) || null) : null;
    return { exams: st.segments, current, next };
  }
  const exams = getExams()
    .map(ex => ({ ...ex, startMs: new Date(ex.start).getTime(), endMs: new Date(ex.end).getTime() }))
    .sort((a, b) => a.startMs - b.startMs);
  const current = getActiveExam(now);
  let next = null;
  if (current) {
    next = exams.find(ex => ex.startMs > current.startMs) || null;
  } else {
    next = exams.find(ex => ex.startMs > now) || null;
  }
  return { exams, current, next };
}

/* 小部件文案：考试 / 晚自习只改标签，不换组件 */
function getWidgetTextMap() {
  const study = !!(window.chronpanelIsStudyMode && window.chronpanelIsStudyMode());
  return study ? {
    subjectEmpty: '暂无晚自习安排', rangeEmpty: '暂无晚自习时间段',
    nextPrefix: '下一节次：', nextEmpty: '暂无下一节次'
  } : {
    subjectEmpty: '暂无考试安排', rangeEmpty: '暂无考试时间段',
    nextPrefix: '下一科目：', nextEmpty: '暂无下一科目'
  };
}

/* 焦点大界面：按配置渲染小部件 */
function updateFocusWidgets(now) {
  const cfg = getWidgetConfig();
  const { current, next } = getWidgetContext(now);
  const L = getWidgetTextMap();
  const d = new Date(now);

  const elSub = document.getElementById('fwSubject');
  const elRange = document.getElementById('fwRange');
  const elNext = document.getElementById('fwNext');
  const elClock = document.getElementById('fwClock');
  if (!elSub || !elRange || !elNext || !elClock) return;

  elSub.hidden = !cfg.subject;
  elRange.hidden = !cfg.range;
  elNext.hidden = !cfg.next;
  elClock.hidden = !cfg.clock;

  if (cfg.subject) elSub.textContent = current ? current.name : L.subjectEmpty;
  if (cfg.range) {
    elRange.textContent = current
      ? fmtDT(current.start) + ' — ' + fmtDT(current.end)
      : L.rangeEmpty;
  }
  if (cfg.next) {
    elNext.innerHTML = next
      ? L.nextPrefix + '<b>' + escapeHtml(next.name) + '</b>（' + fmtDT(next.start) + '）'
      : L.nextEmpty;
  }
  if (cfg.clock) {
    elClock.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }
}

function updateFocusLayout() {
  const isClockMain = focusMode.main === 'clock';
  focusClockView.style.display = isClockMain ? 'block' : 'none';
  focusCdView.style.display = isClockMain ? 'none' : 'block';
  focusPipClockView.style.display = isClockMain ? 'none' : 'block';
  focusPipCdView.style.display = isClockMain ? 'block' : 'none';
}

function enterFocus(mainView) {
  if (focusMode.active) {
    if (mainView !== focusMode.main) {
      focusMode.main = mainView;
      updateFocusLayout();
      renderFocus(Date.now());
    }
    return;
  }
  focusMode.active = true;
  focusMode.main = mainView;
  document.body.classList.add('focus-mode');
  document.body.classList.add('quick-nav-hidden');

  updateFocusLayout();
  renderFocus(Date.now());

  focusOverlay.classList.add('active');
  focusOverlay.setAttribute('aria-hidden', 'false');
  focusPip.classList.add('active');
  focusNavGroup.classList.add('active');
  focusHint.classList.add('active');
}

function exitFocus() {
  if (!focusMode.active) return;
  focusMode.active = false;
  document.body.classList.remove('focus-mode');
  document.body.classList.remove('quick-nav-hidden');
  focusOverlay.classList.remove('active');
  focusOverlay.setAttribute('aria-hidden', 'true');
  focusPip.classList.remove('active');
  focusNavGroup.classList.remove('active');
  focusHint.classList.remove('active');
}

document.getElementById('nowTime').addEventListener('click', () => window.chronpanelNavigate('fullscreenclock'));
document.getElementById('analogClock').addEventListener('click', () => window.chronpanelNavigate('fullscreenclock'));
document.getElementById('standardClock').addEventListener('click', () => window.chronpanelNavigate('fullscreenclock'));
document.getElementById('cdRow').addEventListener('click', () => window.chronpanelNavigate('countdown'));

focusPip.addEventListener('click', () => {
  if (!focusMode.active) return;
  switchFocusMain(focusMode.main === 'clock' ? 'countdown' : 'clock');
});

focusClockView.addEventListener('click', () => {
  if (!focusMode.active) return;
  switchFocusMain('countdown');
});
focusCdView.addEventListener('click', () => {
  if (!focusMode.active) return;
  switchFocusMain('clock');
});

/* 大部件切换：短暂缩放 + 淡入淡出（不改变排版，仅过渡动效） */
const focusMainEl = document.getElementById('focusMain');
let focusSwitchTimer = null;
function switchFocusMain(next) {
  if (!focusMode.active || next === focusMode.main) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  focusMode.main = next;
  if (window.chronpanelSyncHash) window.chronpanelSyncHash(next === 'clock' ? 'fullscreenclock' : 'countdown');
  if (reduced) {
    updateFocusLayout();
    renderFocus(Date.now());
    return;
  }
  clearTimeout(focusSwitchTimer);
  focusMainEl.classList.remove('switching-in');
  focusMainEl.classList.add('switching-out');
  focusSwitchTimer = setTimeout(() => {
    updateFocusLayout();
    renderFocus(Date.now());
    focusMainEl.classList.remove('switching-out');
    focusMainEl.classList.add('switching-in');
    focusSwitchTimer = setTimeout(() => {
      focusMainEl.classList.remove('switching-in');
    }, 280);
  }, 200);
}

focusCloseBtn.addEventListener('click', () => window.chronpanelNavigate('main'));

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && focusMode.active) window.chronpanelNavigate('main');
});

/* =========================================================
   大时间界面小部件配置 + 设置页预览
   ========================================================= */
const WIDGET_KEY = 'focus_widgets_v1';
/* 默认只开启“考试时间段”和“当前时间”；“当前科目”“下一科目”默认关闭（用户可在设置页开启） */
const WIDGET_DEFAULT = { subject: false, range: true, next: false, clock: true };

function getWidgetConfig() {
  try {
    const raw = localStorage.getItem(WIDGET_KEY);
    if (!raw) return { ...WIDGET_DEFAULT };
    const parsed = JSON.parse(raw);
    const cfg = {};
    Object.keys(WIDGET_DEFAULT).forEach(k => {
      cfg[k] = typeof parsed[k] === 'boolean' ? parsed[k] : WIDGET_DEFAULT[k];
    });
    return cfg;
  } catch { return { ...WIDGET_DEFAULT }; }
}
function saveWidgetConfig(cfg) {
  localStorage.setItem(WIDGET_KEY, JSON.stringify(cfg));
}

/* 设置页预览：根据当前勾选渲染大时间界面缩略效果 */
function updateWidgetPreview(now) {
  const box = document.getElementById('widgetPreview');
  if (!box) return;
  const cfg = getWidgetConfig();
  const { current, next } = getWidgetContext(now || Date.now());
  const L = getWidgetTextMap();
  const d = new Date(now || Date.now());
  const parts = [];

  if (cfg.clock) {
    parts.push('<div class="wp-item wp-clock">' +
      pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) + '</div>');
  }
  if (cfg.subject) {
    parts.push('<div class="wp-item wp-subject">' +
      escapeHtml(current ? current.name : L.subjectEmpty) + '</div>');
  }
  if (cfg.range) {
    parts.push('<div class="wp-item wp-range">' +
      (current ? fmtDT(current.start) + ' — ' + fmtDT(current.end) : L.rangeEmpty) + '</div>');
  }
  if (cfg.next) {
    parts.push('<div class="wp-item wp-next">' +
      (next ? L.nextPrefix + '<b>' + escapeHtml(next.name) + '</b>（' + fmtDT(next.start) + '）' : L.nextEmpty) +
      '</div>');
  }
  box.innerHTML = parts.length
    ? parts.join('')
    : '<div class="wp-empty">未启用任何部件，放大界面将只显示倒计时。</div>';
}

/* chips 勾选切换：使用 mdui 的 selectable chip + change 事件 */
(function initWidgetChips() {
  const chips = Array.from(document.querySelectorAll('#widgetChips mdui-chip'));
  if (!chips.length) return;
  const cfg = getWidgetConfig();
  chips.forEach(chip => {
    // 用 JS 属性设置选中态，确保与 localStorage 同步
    chip.selected = !!cfg[chip.dataset.widget];
    chip.addEventListener('change', () => {
      const cur = getWidgetConfig();
      cur[chip.dataset.widget] = !!chip.selected;
      saveWidgetConfig(cur);
      updateWidgetPreview(Date.now());
      if (focusMode.active) updateFocusWidgets(Date.now());
      mdui.snackbar({ message: (chip.selected ? '已启用：' : '已关闭：') + chip.textContent.trim() });
    });
  });
  updateWidgetPreview(Date.now());
})();

/* =========================================================
   设置页 / 底部应用栏导航（横向位移 + 淡入淡出）
   单一状态驱动：所有动画交给 CSS transition，JS 不再用定时器
   改 class，因此快速连点不会出现两个页面同时全透明。
   ========================================================= */
const settingsOverlay = document.getElementById('settingsPageOverlay');
const dashboardPage = document.getElementById('dashboardPage');
const planOverlay = document.getElementById('planPageOverlay');
const navHomeBtn = document.getElementById('navHomeBtn');
const navSettingsBtn = document.getElementById('navSettingsBtn');
const playFab = document.getElementById('playFab');

function isPlanOpen() { return planOverlay && planOverlay.classList.contains('active'); }
function isSettingsOpen() { return document.body.classList.contains('view-settings'); }

/* 唯一的视图切换入口：只有两个稳定状态，中间态由 CSS 自动插值 */
let lastView = null;
function setView(view) {
  const toSettings = view === 'settings';
  document.body.classList.toggle('view-settings', toSettings);
  if (settingsOverlay) settingsOverlay.setAttribute('aria-hidden', String(!toSettings));
  if (navHomeBtn) navHomeBtn.classList.toggle('active', !toSettings);
  if (navSettingsBtn) navSettingsBtn.classList.toggle('active', toSettings);
  if (toSettings) {
    if (isPlanOpen() && window.morphClose) window.morphClose();
    else if (isPlanOpen()) document.getElementById('planCloseBtn').click();
    updateWidgetPreview(Date.now());
  }
  /* 视图切换时平滑滚回顶部：
     - 点 home 从设置页（可能已滚到较下方）返回首页，避免停在空白区；
     - 点 settings 从已滚动的首页进入设置，避免直接落在设置页中段。
     首次初始化 lastView===null 时不滚动，不干扰浏览器恢复滚动位置。 */
  if (lastView !== null && lastView !== view) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  lastView = view;
}
function openSettings() { setView('settings'); }
function closeSettings() { setView('home'); }

/* 底部应用栏按钮：首页 / 设置 */
if (navHomeBtn) navHomeBtn.addEventListener('click', () => window.chronpanelNavigate('main'));
if (navSettingsBtn) navSettingsBtn.addEventListener('click', () => window.chronpanelNavigate('settings'));
/* 右下角 FAB：播放全域时间界面 */
if (playFab) playFab.addEventListener('click', () => window.chronpanelNavigate('fullscreenclock'));

/* 主页"管理考试计划"按钮打开计划页时，回到首页视图 */
const planOpenSync = document.getElementById('openPlanBtn');
if (planOpenSync) planOpenSync.addEventListener('click', () => {
  if (isSettingsOpen()) setView('home');
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && isSettingsOpen()) window.chronpanelNavigate('main');
});

/* 初始化高亮态 */
setView('home');

focusOverlay.addEventListener('click', (e) => {
  if (e.target === focusOverlay) window.chronpanelNavigate('main');
});

/* =========================================================
   科目选择 & 自定义对话框【修复版】
   ========================================================= */
const subjectSelect = document.getElementById('subjectSelect');
const customDialog = document.getElementById('customSubjectDialog');
const customSubjectInput = document.getElementById('customSubjectInput');
const customSubjectCancel = document.getElementById('customSubjectCancel');
const customSubjectConfirm = document.getElementById('customSubjectConfirm');

let lastSubjectValue = '语文';
let pendingCustomSubject = null;

subjectSelect.value = '语文';

subjectSelect.addEventListener('change', (e) => {
  const val = e.target.value;
  if (val === '__custom__') {
    pendingCustomSubject = null;
    customSubjectInput.value = '';
    // 原生mdui-select 用 open=false 关闭下拉，不能调用 .close()
    subjectSelect.open = false;
    // 加微小延时，避开动画/菜单的时序竞争（解决你之前dialog弹不出的联动问题）
    setTimeout(() => {
      customDialog.open = true;
    }, 80);
  } else {
    lastSubjectValue = val;
  }
});


customDialog.addEventListener('closed', () => {
  if (pendingCustomSubject) {
    let customItem = subjectSelect.querySelector('mdui-menu-item[value="__custom_value__"]');
    if (!customItem) {
      customItem = document.createElement('mdui-menu-item');
      customItem.setAttribute('value', '__custom_value__');
      const customOption = subjectSelect.querySelector('mdui-menu-item[value="__custom__"]');
      subjectSelect.insertBefore(customItem, customOption);
    }
    customItem.textContent = pendingCustomSubject;
    subjectSelect.value = '__custom_value__';
    lastSubjectValue = '__custom_value__';
    pendingCustomSubject = null;
  } else {
    // 取消，回退到上一个合法选项
    subjectSelect.value = lastSubjectValue;
  }
});

customSubjectConfirm.addEventListener('click', () => {
  const name = (customSubjectInput.value || '').trim();
  if (!name) {
    mdui.snackbar({ message: '请输入科目名称' });
    return;
  }
  pendingCustomSubject = name;
  customDialog.open = false;
});

customSubjectCancel.addEventListener('click', () => {
  pendingCustomSubject = null;
  customDialog.open = false;
});

customDialog.addEventListener('cancel', () => {
  pendingCustomSubject = null;
});

document.getElementById('examList').addEventListener('click', (e) => {
  const delBtn = e.target.closest('.del-btn');
  if (!delBtn) return;
  const id = delBtn.dataset.id;
  if (!id) return;
  saveExams(getExams().filter(x => x.id !== id));
  render();
});

/* =========================================================
   【新增】自定义科目持久化 + 自定义科目删除管理（DOM已写在HTML内，不再JS注入）
   ========================================================= */
const CUSTOM_SUBJECT_STORE_KEY = "exam_custom_subjects_v1";
const persistCheck = document.getElementById("persistSubjectCheck");
const delSelect = document.getElementById("delCustomSubjectSelect");

// 读取本地存储的自定义科目集合
function getStoredCustomSubjects() {
  try {
    const raw = localStorage.getItem(CUSTOM_SUBJECT_STORE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
function saveStoredCustomSubjects(arr) {
  localStorage.setItem(CUSTOM_SUBJECT_STORE_KEY, JSON.stringify(arr));
}

// 渲染删除下拉菜单
function refreshDelSubjectSelect() {
  const list = getStoredCustomSubjects();
  delSelect.innerHTML = "";
  // 逐个添加已保存科目
  list.forEach(name => {
    const mi = document.createElement('mdui-menu-item');
    mi.value = name;
    mi.textContent = name;
    delSelect.appendChild(mi);
  });
  // 清除全部选项
  const clearAllItem = document.createElement('mdui-menu-item');
  clearAllItem.value = "__CLEAR_ALL__";
  clearAllItem.textContent = "清除所有自定义科目";
  delSelect.appendChild(clearAllItem);
  // 无自定义科目时，清除全部置灰
  clearAllItem.disabled = list.length === 0;
}

// 监听删除select变化
delSelect.addEventListener('change', () => {
  const val = delSelect.value;
  if (!val) return;
  const stored = getStoredCustomSubjects();
  if (val === "__CLEAR_ALL__") {
    saveStoredCustomSubjects([]);
    // 清理主select里所有__custom_value__条目
    subjectSelect.querySelectorAll('mdui-menu-item[value="__custom_value__"]').forEach(el => el.remove());
    subjectSelect.value = lastSubjectValue;
    mdui.snackbar({ message: "已清空全部保存的自定义科目" });
  } else {
    const newList = stored.filter(s => s !== val);
    saveStoredCustomSubjects(newList);
    // 移除主下拉里对应的自定义选项
    subjectSelect.querySelectorAll('mdui-menu-item[value="__custom_value__"]').forEach(el => {
      if(el.textContent.trim() === val.trim()) el.remove();
    });
    mdui.snackbar({ message: `已删除科目：${val}` });
  }
  delSelect.value = "";
  refreshDelSubjectSelect();
});

// 打开dialog时刷新下拉列表
customDialog.addEventListener('open', () => {
  refreshDelSubjectSelect();
});

// 覆盖原有确认按钮事件
customSubjectConfirm.onclick = null;
customSubjectConfirm.addEventListener('click', () => {
  const name = (customSubjectInput.value || '').trim();
  if (!name) {
    mdui.snackbar({ message: '请输入科目名称' });
    return;
  }
  pendingCustomSubject = name;
  // 如果勾选保存，写入localStorage（去重）
  if (persistCheck.checked) {
    let stored = getStoredCustomSubjects();
    if (!stored.includes(name)) {
      stored.push(name);
      saveStoredCustomSubjects(stored);
    }
  }
  customDialog.open = false;
});

// Dialog关闭回调
customDialog.removeEventListener('closed', function(){});
customDialog.addEventListener('closed', () => {
  // 原有逻辑：临时自定义科目
  if (pendingCustomSubject) {
    let customItem = subjectSelect.querySelector('mdui-menu-item[value="__custom_value__"]');
    if (!customItem) {
      customItem = document.createElement('mdui-menu-item');
      customItem.setAttribute('value', '__custom_value__');
      const customOption = subjectSelect.querySelector('mdui-menu-item[value="__custom__"]');
      subjectSelect.insertBefore(customItem, customOption);
    }
    customItem.textContent = pendingCustomSubject;
    subjectSelect.value = '__custom_value__';
    lastSubjectValue = '__custom_value__';
    pendingCustomSubject = null;
  } else {
    subjectSelect.value = lastSubjectValue;
  }

  // 关闭Dialog后，把localStorage里面所有持久化科目批量同步进主下拉（去重）
  const stored = getStoredCustomSubjects();
  const customMarkerOption = subjectSelect.querySelector('mdui-menu-item[value="__custom__"]');
  stored.forEach(subName => {
    const exist = Array.from(subjectSelect.querySelectorAll('mdui-menu-item[value="__custom_value__"]')).some(el => el.textContent.trim() === subName.trim());
    if (!exist) {
      const newMi = document.createElement('mdui-menu-item');
      newMi.value = "__custom_value__";
      newMi.textContent = subName;
      subjectSelect.insertBefore(newMi, customMarkerOption);
    }
  });

  // 关闭弹窗重置控件状态
  customSubjectInput.value = "";
  persistCheck.checked = false;
});

// 页面初始化加载持久化科目
function loadPersistSubjectOnBoot() {
  const stored = getStoredCustomSubjects();
  const customMarkerOption = subjectSelect.querySelector('mdui-menu-item[value="__custom__"]');
  stored.forEach(subName => {
    const exist = Array.from(subjectSelect.querySelectorAll('mdui-menu-item[value="__custom_value__"]')).some(el => el.textContent.trim() === subName.trim());
    if (!exist) {
      const newMi = document.createElement('mdui-menu-item');
      newMi.value = "__custom_value__";
      newMi.textContent = subName;
      subjectSelect.insertBefore(newMi, customMarkerOption);
    }
  });
}
loadPersistSubjectOnBoot();




/* =========================================================
   导入考试日程
   - 来源：CSV / TSV / TXT / XLSX 文件，或直接粘贴文本
   - 表格方向、表头位置、实际内容范围、每列含义全部由用户指定
   - 程序只按用户的选择组装数据，不自动判断列含义
   ========================================================= */
(function initExamImport() {
  const $ = id => document.getElementById(id);
  const fileInput = $('importFile'), fileNameEl = $('importFileName');
  const pickBtn = $('importPickBtn'), parseBtn = $('importParseBtn');
  const parseMsg = $('importParseMsg');
  const cfg = $('importConfig');
  const orientSel = $('importOrientation');
  const headerField = $('importHeaderRow'), startField = $('importStartRow'), endField = $('importEndRow');
  const columnsBox = $('importColumns'), previewBox = $('importPreview');
  const resultMsg = $('importResultMsg');
  const confirmBtn = $('importConfirmBtn'), cancelBtn = $('importCancelBtn');
  const sepSel = $('importSep');
  if (!parseBtn || !cfg) return;

  let rawMatrix = [];      // 解析出的二维表格
  let fieldMap = [];       // 每个字段列用户指定的类型
  let parsedRecords = [];  // 当前组装出的考试记录

  // 文件校验：扩展名白名单 + 按类型限制体积，防止超大文件把浏览器卡死
  const MAX_FILE_BYTES = {
    csv: 5 * 1024 * 1024, tsv: 5 * 1024 * 1024, txt: 5 * 1024 * 1024,
    xlsx: 10 * 1024 * 1024, xls: 10 * 1024 * 1024
  };
  const SUPPORTED_EXTS = Object.keys(MAX_FILE_BYTES);
  function fileExt(f) { return ((f && f.name ? f.name.split('.').pop() : '') || '').toLowerCase(); }
  function validateFile(f) {
    const ext = fileExt(f);
    if (!SUPPORTED_EXTS.includes(ext)) return '导入失败，请检查文件。';
    if (f.size > MAX_FILE_BYTES[ext]) {
      return '导入失败，请优化文件大小（<=' + (MAX_FILE_BYTES[ext] / (1024 * 1024)) + ' MB）';
    }
    return null;
  }
  function snack(msg) {
    if (window.mdui && mdui.snackbar) mdui.snackbar({ message: msg });
  }

  const FIELD_TYPES = [
    ['ignore',  '忽略此列'],
    ['subject', '科目名称'],
    ['date',    '日期（年月日）'],
    ['start',   '开始时间'],
    ['end',     '结束时间'],
    ['range',   '起止时间段（如 8:00-10:00）']
  ];

  function setMsg(el, text, kind) {
    if (!el) return;
    el.textContent = text || '';
    el.className = 'import-msg' + (kind ? ' ' + kind : '');
  }

  if (pickBtn) pickBtn.addEventListener('click', () => fileInput && fileInput.click());

  /* ---------- 文本编码 / 分隔符（编码固定自动识别） ---------- */
  function decodeText(buf) {
    const bytes = new Uint8Array(buf);
    // 先按严格 UTF-8 试，失败则 GB18030（覆盖 txt/csv/tsv 常见中文编码）
    try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
    catch { return new TextDecoder('gb18030').decode(bytes); }
  }

  function detectSep(text) {
    const line = (text.split(/\r?\n/).find(l => l.trim()) || '');
    const score = s => (line.match(new RegExp(s === '\t' ? '\t' : '\\' + s, 'g')) || []).length;
    const tabs = score('\t'), commas = score(','), semis = score(';');
    const max = Math.max(tabs, commas, semis);
    if (max === 0) return '\t';
    if (max === tabs) return '\t';
    if (max === commas) return ',';
    return ';';
  }

  function splitDelimited(text, sep) {
    const rows = [];
    let row = [], cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '"') {
        if (quoted && text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = !quoted;
      } else if (ch === sep && !quoted) {
        row.push(cell); cell = '';
      } else if (ch === '\n' && !quoted) {
        row.push(cell); rows.push(row); row = []; cell = '';
      } else if (ch === '\r' && !quoted) {
        // 忽略 CR
      } else {
        cell += ch;
      }
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    // 去掉尾部完全空行
    while (rows.length && rows[rows.length - 1].every(c => String(c).trim() === '')) rows.pop();
    return rows;
  }

  /* ---------- 读取来源 → 二维表 ---------- */
  // mdui-select 是自定义元素，组件未升级或清空时 value 可能读成空串，统一兜底
  function selValue(el, fallback) {
    const v = el && el.value;
    return (v === undefined || v === null || v === '') ? fallback : v;
  }
  function chosenSep(text) {
    const v = selValue(sepSel, 'auto');
    if (v === 'tab') return '\t';
    if (v === 'comma') return ',';
    if (v === 'semicolon') return ';';
    return detectSep(text);   // auto 或空值 → 自动识别
  }

  function parseFile(cb, fileOverride) {
    const f = fileOverride || (fileInput && fileInput.files && fileInput.files[0]);
    if (!f) { cb(null, '请先选择文件'); return; }
    const ext = (f.name.split('.').pop() || '').toLowerCase();
    const reader = new FileReader();
    reader.onerror = () => cb(null, '文件读取失败');
    if (ext === 'xlsx' || ext === 'xls') {
      if (typeof XLSX === 'undefined') { cb(null, 'XLSX 解析组件未加载（src/xlsx.full.min.js）'); return; }
      reader.readAsArrayBuffer(f);
      reader.onload = () => {
        try {
          const wb = XLSX.read(new Uint8Array(reader.result), { type: 'array' });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const arr = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false });
          cb(arr, null);
        } catch (e) { cb(null, 'XLSX 解析失败：' + e.message); }
      };
    } else {
      reader.readAsArrayBuffer(f);
      reader.onload = () => {
        const text = decodeText(reader.result);
        cb(splitDelimited(text, chosenSep(text)), null);
      };
    }
  }

  function parseFromText(cb) {
    const tf = $('importText');
    const text = tf ? (tf.value || '') : '';
    if (!text.trim()) { cb(null, '请粘贴表格内容'); return; }
    cb(splitDelimited(text, chosenSep(text)), null);
  }

  /* ---------- 方向 / 范围 → 统一的字段视图 ---------- */
  function orientation() { return ((orientSel && orientSel.value) || 'vertical') === 'horizontal' ? 'horizontal' : 'vertical'; }
  function numOf(el, fallback) {
    const n = parseInt(el && el.value, 10);
    return isNaN(n) ? fallback : n;
  }
  function dims() {
    const horizontal = orientation() === 'horizontal';
    const header = numOf(headerField, 1);
    const s = numOf(startField, 2), e = numOf(endField, 6);
    const fieldCount = horizontal ? rawMatrix.length : rawMatrix.reduce((m, r) => Math.max(m, r.length), 0);
    const lo = Math.min(s, e), hi = Math.max(s, e);
    const recordCount = Math.max(0, hi - lo + 1);
    return { horizontal, header, lo, hi, fieldCount, recordCount };
  }
  function fieldLabel(f, d) {
    // 纵向：表头在第 h 行，字段是列 → rawMatrix[h-1][f]
    // 横向：表头在第 h 列，字段是行 → rawMatrix[f][h-1]
    const row = d.horizontal ? (rawMatrix[f] || []) : (rawMatrix[d.header - 1] || []);
    const v = row[d.horizontal ? d.header - 1 : f];
    return (v && String(v).trim()) || (d.horizontal ? '第 ' + (f + 1) + ' 行' : '第 ' + (f + 1) + ' 列');
  }
  function cellAt(r, f, d) {
    const n = d.lo + r;
    const v = d.horizontal ? (rawMatrix[f] || [])[n - 1] : (rawMatrix[n - 1] || [])[f];
    return v === undefined || v === null ? '' : String(v).trim();
  }
  function sampleFor(f, d) {
    const out = [];
    for (let r = 0; r < Math.min(d.recordCount, 3); r++) {
      const v = cellAt(r, f, d);
      if (v) out.push(v);
    }
    return out.join(' / ');
  }

  /* ---------- 日期 / 时间解析 ---------- */
  function normText(raw) {
    return String(raw === undefined || raw === null ? '' : raw)
      .replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
      .replace(/：/g, ':').replace(/[－—–～~]/g, '-')
      .replace(/年|月|日|号/g, '/').trim();
  }
  function parseDate(raw) {
    const s = normText(raw);
    // 年月日分隔符统一为 /，同时兼容 2026-12-02、2026/12/02、2026.12.02
    let m = s.match(/(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
    if (m) return { y: +m[1], mo: +m[2], d: +m[3] };
    m = s.match(/(?:^|[^\d])(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.]|$)/);
    if (m) return { y: new Date().getFullYear(), mo: +m[1], d: +m[2] };
    return null;
  }
  function parseTime(raw) {
    const s = normText(raw);
    const m = s.match(/(\d{1,2}):(\d{2})/);
    if (m) return { h: +m[1], mi: +m[2] };
    return null;
  }
  function parseRange(raw) {
    const s = normText(raw);
    const parts = s.split('-').filter(x => x.trim() !== '');
    if (parts.length >= 2) {
      const a = parseTime(parts[0]), b = parseTime(parts[1]);
      if (a && b) return [a, b];
    }
    return null;
  }
  function makeDT(dateObj, t) {
    const y = dateObj ? dateObj.y : new Date().getFullYear();
    const mo = dateObj ? dateObj.mo : new Date().getMonth() + 1;
    const d = dateObj ? dateObj.d : new Date().getDate();
    return y + '-' + pad(mo) + '-' + pad(d) + 'T' + pad(t.h) + ':' + pad(t.mi);
  }
  function cellDT(raw, fallbackDate) {
    const dp = parseDate(raw) || fallbackDate;
    const t = parseTime(raw);
    return t ? makeDT(dp, t) : null;
  }

  /* ---------- 按用户指定的列含义组装考试 ---------- */
  function buildRecords() {
    const d = dims();
    const out = [];
    const errors = [];
    for (let r = 0; r < d.recordCount; r++) {
      const vals = { subject: [], date: [], start: [], end: [], range: [] };
      for (let f = 0; f < d.fieldCount; f++) {
        const type = fieldMap[f];
        if (!type || type === 'ignore' || !vals.hasOwnProperty(type)) continue;
        const v = cellAt(r, f, d);
        if (v) vals[type].push(v);
      }
      if (!vals.subject.length && !vals.start.length && !vals.range.length) continue;

      const name = (vals.subject.find(v => v.trim()) || '').trim();
      const dateText = vals.date.find(v => parseDate(v)) || '';
      const baseDate = parseDate(dateText);
      let start = null, end = null;

      if (vals.range.length) {
        const rg = parseRange(vals.range[0]);
        if (rg) {
          const rd = parseDate(vals.range[0]) || baseDate;
          start = makeDT(rd, rg[0]);
          end = makeDT(rd, rg[1]);
        }
      }
      if (!start && vals.start.length) start = cellDT(vals.start[0], baseDate);
      if (!end && vals.end.length) end = cellDT(vals.end[0], baseDate);

      if (!start) start = cellDT(vals.subject[0] || '', baseDate);
      if (start && !end) {
        // 结束时间未指定时，默认开始后 2 小时（仅占位，用户可再编辑）
        const dt = new Date(start);
        if (!isNaN(dt.getTime())) {
          dt.setHours(dt.getHours() + 2);
          end = dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate()) +
                'T' + pad(dt.getHours()) + ':' + pad(dt.getMinutes());
        }
      }

      if (!name || !start || !end) {
        errors.push('第 ' + (d.lo + r) + (d.horizontal ? ' 列' : ' 行') + '：缺少' +
          (!name ? '科目 ' : '') + (!start ? '开始时间 ' : '') + (!end ? '结束时间' : ''));
        continue;
      }
      out.push({ name, start, end });
    }
    return { records: out, errors };
  }

  /* ---------- 渲染用户指定列的下拉 ---------- */
  function renderColumns() {
    const d = dims();
    if (!d.fieldCount) { columnsBox.innerHTML = '<div class="import-msg err">未解析到任何字段</div>'; return; }
    while (fieldMap.length < d.fieldCount) fieldMap.push('ignore');
    fieldMap.length = d.fieldCount;

    let html = '';
    for (let f = 0; f < d.fieldCount; f++) {
      const label = escapeHtml(fieldLabel(f, d));
      const sample = escapeHtml(sampleFor(f, d));
      const opts = FIELD_TYPES.map(([v, t]) =>
        '<mdui-menu-item value="' + v + '"' + (fieldMap[f] === v ? ' selected' : '') + '>' + t + '</mdui-menu-item>'
      ).join('');
      html += '<div class="import-col-item">' +
        '<div class="import-col-name">' + label + (sample ? '<br><span style="opacity:.7">' + sample + '</span>' : '') + '</div>' +
        '<mdui-select class="imp-field-type" data-f="' + f + '" variant="outlined" label="这一列是" value="' + fieldMap[f] + '">' +
        opts + '</mdui-select></div>';
    }
    columnsBox.innerHTML = html;
    columnsBox.querySelectorAll('.imp-field-type').forEach(sel => {
      sel.addEventListener('change', () => {
        fieldMap[+sel.dataset.f] = sel.value || 'ignore';
        renderPreview();
      });
    });
  }

  /* ---------- 渲染预览 ---------- */
  function renderPreview() {
    const res = buildRecords();
    parsedRecords = res.records;
    let html = '<table><thead><tr><th>科目</th><th>开始</th><th>结束</th></tr></thead><tbody>';
    if (!parsedRecords.length) {
      html += '<tr><td colspan="3" style="color:rgb(var(--mdui-color-on-surface-variant))">请在上方为每一列指定含义后查看预览</td></tr>';
    } else {
      parsedRecords.slice(0, 12).forEach(x => {
        html += '<tr><td>' + escapeHtml(x.name) + '</td><td>' + fmtDT(x.start) + '</td><td>' + fmtDT(x.end) + '</td></tr>';
      });
    }
    html += '</tbody></table>';
    if (parsedRecords.length > 12) html += '<div class="import-msg">仅显示前 12 条，共 ' + parsedRecords.length + ' 条</div>';
    previewBox.innerHTML = html;

    const msgs = [];
    if (!parsedRecords.length) msgs.push('尚未生成有效记录。');
    else msgs.push('可导入 ' + parsedRecords.length + ' 条。');
    if (res.errors.length) msgs.push('跳过 ' + res.errors.length + ' 行：' + res.errors.slice(0, 3).join('；'));
    setMsg(resultMsg, msgs.join(' '), parsedRecords.length ? 'ok' : 'err');
    if (confirmBtn) confirmBtn.disabled = parsedRecords.length === 0;
  }

  function refreshConfig() {
    const d = dims();
    const unit = d.horizontal ? '列' : '行';
    if (headerField) headerField.setAttribute('label', '表头在第几' + unit);
    if (startField) startField.setAttribute('label', '实际内容从第几' + unit);
    if (endField) endField.setAttribute('label', '实际内容到第几' + unit);
    renderColumns();
    renderPreview();
  }

  [orientSel, headerField, startField, endField].forEach(el => {
    if (!el) return;
    el.addEventListener('change', refreshConfig);
    el.addEventListener('input', refreshConfig);
  });

  /* ---------- 解析（选择文件 / 拖入文件 / 粘贴文本共用） ---------- */
  function runParse(fileOverride, showDelay) {
    const tf = $('importText');
    const hasText = !!(tf && String(tf.value || '').trim());
    const f = fileOverride || (fileInput && fileInput.files && fileInput.files[0]);
    // 显式拖入/选中的文件优先；否则文本框有内容就解析文本
    const isFile = !!fileOverride || (!hasText && !!f);
    if (isFile) {
      const bad = validateFile(f);
      if (bad) { setMsg(parseMsg, bad, 'err'); cfg.hidden = true; snack(bad); return; }
    }
    const done = (matrix, err) => {
      if (err) { setMsg(parseMsg, err, 'err'); cfg.hidden = true; return; }
      if (!matrix || !matrix.length) { setMsg(parseMsg, '表格内容为空', 'err'); cfg.hidden = true; return; }
      rawMatrix = matrix;
      fieldMap = [];
      setMsg(parseMsg, '已解析 ' + matrix.length + ' 行 × ' +
        matrix.reduce((m, r) => Math.max(m, r.length), 0) + ' 列，请在弹出的窗口中审阅。', 'ok');
      cfg.hidden = false;
      if (isFile && f) snack('已导入：' + f.name + '。');
      // 解析成功后弹出审阅对话框（拖入场景延迟到涟漪动画结束）
      if (showDelay) setTimeout(() => openReview(matrix), showDelay);
      else openReview(matrix);
    };
    if (isFile) parseFile(done, f); else parseFromText(done);
  }
  parseBtn.addEventListener('click', () => runParse());

  if (cancelBtn) cancelBtn.addEventListener('click', () => {
    cfg.hidden = true;
    rawMatrix = []; fieldMap = []; parsedRecords = [];
    setMsg(parseMsg, '');
  });

  /* =========================================================
     表格审阅对话框：自动猜测 + 可视化 + 行列功能由用户审阅
     - 程序只预填选项框，绝不自动导入
     ========================================================= */
  // “数据（一条记录）”不再是逐行/逐列选项，而由 dialog 顶部的表格方向统一决定，
  // 因此与字段角色天然互斥；表头也提升为顶层选项。逐项只保留字段角色与忽略。
  const ROLES = [
    ['ignore', '忽略'], ['subject', '科目名称'], ['date', '日期'],
    ['start', '开始时间'], ['end', '结束时间'], ['range', '起止时间段']
  ];
  const FIELD_ROLES = ['subject', 'date', 'start', 'end', 'range'];
  const ROLE_LABEL = Object.fromEntries(ROLES);
  function roleOpts(sel) {
    return ROLES.map(([v, t]) =>
      '<mdui-menu-item value="' + v + '"' + (v === sel ? ' selected' : '') + '>' + t + '</mdui-menu-item>'
    ).join('');
  }
  function cellStr(r, c) {
    const row = rawMatrix[r];
    const v = row ? row[c] : '';
    return v === undefined || v === null ? '' : String(v).trim();
  }
  function guessOne(samples) {
    const vals = samples.map(v => String(v || '').trim()).filter(Boolean);
    if (!vals.length) return 'ignore';
    const need = Math.max(1, Math.ceil(vals.length / 2));
    if (vals.filter(v => parseRange(v)).length >= need) return 'range';
    if (vals.filter(v => parseDate(v)).length >= need) return 'date';
    if (vals.filter(v => parseTime(v)).length >= need) return 'time';
    if (vals.filter(v => !/^\d+$/.test(v) && v.length <= 12).length >= need) return 'subject';
    return 'ignore';
  }
  // 猜测整张表的结构：默认纵向，检测到首列为表头则横向。
  // force 用于用户手动切换方向后重新预填字段（'vertical' / 'horizontal'）。
  function guessLayout(force) {
    const maxCols = rawMatrix.reduce((m, r) => Math.max(m, r.length), 0);
    const isData = v => !!(parseDate(v) || parseTime(v) || parseRange(v));
    const rowHits = rawMatrix.map(row => row.reduce((n, v) => n + (isData(String(v || '').trim()) ? 1 : 0), 0));
    const colHits = Array.from({ length: maxCols }, (_, c) =>
      rawMatrix.reduce((n, row) => n + (isData(String((row[c] === undefined ? '' : row[c])).trim()) ? 1 : 0), 0));
    const firstRowHits = rowHits[0] || 0, restRowHits = rowHits.slice(1).reduce((a, b) => a + b, 0);
    const firstColHits = colHits[0] || 0, restColHits = colHits.slice(1).reduce((a, b) => a + b, 0);
    // 字段名判据：首列多为“科目/日期/起止时间”等标签 → 横向；首行多为标签 → 纵向
    const LABEL_RE = /科目|学科|课程|日期|时间|时段|起止|开始|结束|subject|date|time|start|end|range/i;
    const labelHit = v => LABEL_RE.test(String(v === undefined || v === null ? '' : v).trim());
    const rowLabelScore = (rawMatrix[0] || []).filter(labelHit).length;
    const colLabelScore = rawMatrix.filter(row => labelHit(row[0])).length;
    let autoHorizontal;
    if (rowLabelScore !== colLabelScore) autoHorizontal = colLabelScore > rowLabelScore;
    else autoHorizontal = firstColHits === 0 && restColHits > 0 && firstRowHits > 0;
    const horizontal = force === 'horizontal' ? true : (force === 'vertical' ? false : autoHorizontal);

    const rowRoles = rawMatrix.map(() => 'ignore');
    const colRoles = Array.from({ length: maxCols }, () => 'ignore');
    const guessCells = [];
    const nonEmptyRow = r => rawMatrix[r].some(v => String(v === undefined || v === null ? '' : v).trim() !== '');

    function assignFields(axisRoles, fieldCount, getSample, markCell) {
      const guesses = [];
      for (let f = 0; f < fieldCount; f++) guesses.push(guessOne(getSample(f)));
      let timeSeen = 0;
      for (let f = 0; f < fieldCount; f++) {
        let g = guesses[f];
        if (g === 'time') { g = timeSeen === 0 ? 'start' : 'end'; timeSeen++; }
        axisRoles[f] = FIELD_ROLES.indexOf(g) >= 0 ? g : 'ignore';
        if (FIELD_ROLES.indexOf(g) >= 0) {
          const sample = getSample(f).find(v => String(v || '').trim());
          if (sample) markCell(f, sample);
        }
      }
    }

    if (!horizontal) {
      if (rawMatrix.length) rowRoles[0] = 'header';
      for (let r = 1; r < rawMatrix.length; r++) if (nonEmptyRow(r)) rowRoles[r] = 'record';
      assignFields(colRoles, maxCols,
        f => rawMatrix.slice(1).map(row => row[f]),
        (f, sample) => {
          const r = rawMatrix.slice(1).findIndex(row => String(row[f] || '').trim() === String(sample).trim());
          guessCells.push({ r: r + 1, c: f });
        });
    } else {
      if (maxCols) colRoles[0] = 'header';
      for (let c = 1; c < maxCols; c++) {
        if (rawMatrix.some(row => String(row[c] === undefined ? '' : row[c]).trim())) colRoles[c] = 'record';
      }
      assignFields(rowRoles, rawMatrix.length,
        r => Array.from({ length: maxCols }, (_, c) => rawMatrix[r][c]),
        (r, sample) => {
          const c = Array.from({ length: maxCols }, (_, i) => i)
            .find(i => String(rawMatrix[r][i] || '').trim() === String(sample).trim());
          guessCells.push({ r, c });
        });
    }
    const header = horizontal
      ? (colRoles.length > 0 && colRoles[0] === 'header')
      : (rowRoles.length > 0 && rowRoles[0] === 'header');
    return { rowRoles, colRoles, guessCells, horizontal, maxCols, header };
  }

  /* ---------- 审阅表格：mdui-dropdown 角色选项 + 顶层方向/表头选项 ---------- */
  function rvOrientationValue() {
    const seg = $('rvOrientation');
    if (!seg) return 'vertical';
    let v = seg.value || seg.getAttribute('data-orientation');
    if (!v) {
      const btn = seg.querySelector('mdui-segmented-button[selected]');
      if (btn) v = btn.getAttribute('value');
    }
    return v === 'horizontal' ? 'horizontal' : 'vertical';
  }
  function rvHeaderChecked() {
    const el = $('rvHeader');
    if (!el) return true;
    if (typeof el.checked === 'boolean') return el.checked;
    return el.hasAttribute('checked');
  }
  function roleDropdown(axis, index, value, disabled) {
    const v = FIELD_ROLES.indexOf(value) >= 0 ? value : 'ignore';
    const cls = axis === 'col' ? 'rv-col-role' : 'rv-row-role';
    const idxAttr = axis === 'col' ? 'data-c' : 'data-r';
    const trigText = disabled ? (axis === 'col' ? '数据记录（按列）' : '数据记录（按行）') : ROLE_LABEL[v];
    return '<mdui-dropdown class="rv-role-dd ' + cls + '" ' + idxAttr + '="' + index + '"'
      + ' data-value="' + v + '"' + (disabled ? ' disabled' : '') + '>'
      + '<button type="button" slot="trigger" class="rv-role-trigger">' + trigText + '</button>'
      + '<mdui-menu selects="single" value="' + v + '" class="rv-role-menu">' + roleOpts(v) + '</mdui-menu>'
      + '</mdui-dropdown>';
  }
  function rvRoleValue(dd) {
    if (!dd) return 'ignore';
    const menu = dd.querySelector('mdui-menu');
    let v = menu && menu.value;
    if (!v && menu) v = menu.getAttribute('value');
    if (!v && menu) {
      const selected = menu.querySelector('mdui-menu-item[selected]');
      if (selected) v = selected.getAttribute('value');
    }
    if (!v) v = dd.getAttribute('data-value');
    return FIELD_ROLES.indexOf(v) >= 0 || v === 'ignore' ? v : 'ignore';
  }
  function setRvRoleValue(dd, value) {
    if (!dd) return;
    const v = FIELD_ROLES.indexOf(value) >= 0 ? value : 'ignore';
    dd.setAttribute('data-value', v);
    const menu = dd.querySelector('mdui-menu');
    if (menu) {
      menu.setAttribute('value', v);
      try { menu.value = v; } catch (_) {}
      menu.querySelectorAll('mdui-menu-item').forEach(item => {
        if (item.getAttribute('value') === v) item.setAttribute('selected', '');
        else item.removeAttribute('selected');
      });
    }
    const trig = dd.querySelector('.rv-role-trigger');
    if (trig) trig.textContent = ROLE_LABEL[v];
  }
  // 把审阅结果同步回老配置区（保留原有手动配置流程，不让其失效）
  function syncLegacyConfigFromReview() {
    const rvTable = $('rvTable');
    if (!rvTable || !rawMatrix.length) return;
    const horizontal = rvOrientationValue() === 'horizontal';
    const roles = Array.from(rvTable.querySelectorAll(horizontal ? '.rv-row-role' : '.rv-col-role')).map(rvRoleValue);
    if (orientSel) orientSel.value = horizontal ? 'horizontal' : 'vertical';
    if (headerField) headerField.value = '1';
    if (startField) startField.value = '2';
    if (endField) endField.value = String(horizontal ? roles.length : rawMatrix.length);
    fieldMap = roles.map(v => FIELD_ROLES.indexOf(v) >= 0 ? v : 'ignore');
    try { refreshConfig(); } catch (_) {}
  }
  // 方向切换：非字段侧 dropdown 禁用；字段侧按新方向重新预填（或保留用户已选）
  function applyReviewOrientation(reguess) {
    const rvTable = $('rvTable');
    if (!rvTable) return;
    const ori = rvOrientationValue();
    const horizontal = ori === 'horizontal';
    const seg = $('rvOrientation');
    if (seg) {
      seg.setAttribute('data-orientation', ori);
      if (seg.value !== ori) seg.value = ori;
    }
    const headerEl = $('rvHeader');
    if (headerEl) headerEl.textContent = horizontal ? '首列是表头' : '首行是表头';
    if (reguess) {
      const g = guessLayout(ori);
      const roles = horizontal ? g.rowRoles : g.colRoles;
      rvTable.querySelectorAll(horizontal ? '.rv-row-role' : '.rv-col-role')
        .forEach((dd, i) => setRvRoleValue(dd, roles[i]));
    }
    rvTable.querySelectorAll('.rv-col-role').forEach(dd => {
      const off = horizontal;
      dd.disabled = off;
      if (off) dd.setAttribute('disabled', ''); else dd.removeAttribute('disabled');
      const trig = dd.querySelector('.rv-role-trigger');
      if (trig) trig.textContent = off ? '数据记录（按列）' : ROLE_LABEL[rvRoleValue(dd)];
    });
    rvTable.querySelectorAll('.rv-row-role').forEach(dd => {
      const off = !horizontal;
      dd.disabled = off;
      if (off) dd.setAttribute('disabled', ''); else dd.removeAttribute('disabled');
      const trig = dd.querySelector('.rv-role-trigger');
      if (trig) trig.textContent = off ? '数据记录（按行）' : ROLE_LABEL[rvRoleValue(dd)];
    });
    syncLegacyConfigFromReview();
    updateReviewCount();
  }

  function openReview(matrix) {
    rawMatrix = matrix;
    const rvTable = $('rvTable');
    if (!rvTable) return;
    const g = guessLayout();
    let html = '<thead><tr><th class="rv-corner"><span class="rv-idx">行 ＼ 列</span></th>';
    for (let c = 0; c < g.maxCols; c++) {
      html += '<th><div class="rv-idx">列 ' + (c + 1) + '</div>'
        + roleDropdown('col', c, g.colRoles[c], g.horizontal) + '</th>';
    }
    html += '</tr></thead><tbody>';
    rawMatrix.forEach((row, r) => {
      html += '<tr><th class="rv-rowhead"><div class="rv-idx">第 ' + (r + 1) + ' 行</div>'
        + roleDropdown('row', r, g.rowRoles[r], !g.horizontal) + '</th>';
      for (let c = 0; c < g.maxCols; c++) {
        const marked = g.guessCells.some(x => x.r === r && x.c === c);
        const v = cellStr(r, c);
        html += '<td' + (marked ? ' class="rv-cell-guess"' : '') + ' title="' + escapeHtml(v) + '">' + escapeHtml(v) + '</td>';
      }
      html += '</tr>';
    });
    html += '</tbody>';
    rvTable.innerHTML = html;
    rvTable.querySelectorAll('.rv-role-dd').forEach(dd => {
      const menu = dd.querySelector('mdui-menu');
      if (!menu) return;
      menu.addEventListener('change', () => {
        setRvRoleValue(dd, rvRoleValue(dd));
        syncLegacyConfigFromReview();
        updateReviewCount();
      });
    });
    const seg = $('rvOrientation');
    if (seg) {
      const ori = g.horizontal ? 'horizontal' : 'vertical';
      seg.setAttribute('data-orientation', ori);
      if (seg.value !== ori) seg.value = ori;
    }
    const headerEl = $('rvHeader');
    if (headerEl) {
      if (typeof headerEl.checked === 'boolean') headerEl.checked = !!g.header;
      if (g.header) headerEl.setAttribute('checked', '');
      else headerEl.removeAttribute('checked');
    }
    applyReviewOrientation(false);
    const dlg = $('tableReviewDialog');
    if (dlg) dlg.open = true;
  }

  function assembleVals(vals) {
    const name = (vals.subject.find(v => v.trim()) || '').trim();
    const dateText = vals.date.find(v => parseDate(v)) || '';
    const baseDate = parseDate(dateText);
    let start = null, end = null;
    if (vals.range.length) {
      const rg = parseRange(vals.range[0]);
      if (rg) {
        const rd = parseDate(vals.range[0]) || baseDate;
        start = makeDT(rd, rg[0]); end = makeDT(rd, rg[1]);
      }
    }
    if (!start && vals.start.length) start = cellDT(vals.start[0], baseDate);
    if (!end && vals.end.length) end = cellDT(vals.end[0], baseDate);
    if (!start) start = cellDT(vals.subject[0] || '', baseDate);
    if (start && !end) {
      const dt = new Date(start);
      if (!isNaN(dt.getTime())) {
        dt.setHours(dt.getHours() + 2);
        end = dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate())
          + 'T' + pad(dt.getHours()) + ':' + pad(dt.getMinutes());
      }
    }
    return (name && start && end) ? { name, start, end } : null;
  }

  function collectReview() {
    const rvTable = $('rvTable');
    if (!rvTable) return { records: [], errors: 0 };
    // 记录由顶层方向决定；字段角色只从可用的一侧 dropdown 读取，两者互斥
    const horizontal = rvOrientationValue() === 'horizontal';
    const withHeader = rvHeaderChecked();
    const fields = Array.from(rvTable.querySelectorAll(horizontal ? '.rv-row-role' : '.rv-col-role'))
      .map((dd, f) => ({ f, type: rvRoleValue(dd) }))
      .filter(x => FIELD_ROLES.indexOf(x.type) >= 0);
    const records = [];
    let errors = 0;
    function addFrom(getValue) {
      const vals = { subject: [], date: [], start: [], end: [], range: [] };
      fields.forEach(({ f, type }) => {
        const v = getValue(f);
        if (v) vals[type].push(v);
      });
      const rec = assembleVals(vals);
      if (rec) records.push(rec); else errors++;
    }
    const nonEmpty = arr => arr.some(v => String(v === undefined || v === null ? '' : v).trim() !== '');
    if (horizontal) {
      const maxCols = rvTable.querySelectorAll('thead th').length - 1;
      for (let c = 0; c < maxCols; c++) {
        if (withHeader && c === 0) continue;
        if (!nonEmpty(rawMatrix.map(row => row[c]))) continue;
        addFrom(f => cellStr(f, c));
      }
    } else {
      for (let r = 0; r < rawMatrix.length; r++) {
        if (withHeader && r === 0) continue;
        if (!nonEmpty(rawMatrix[r])) continue;
        addFrom(f => cellStr(r, f));
      }
    }
    return { records, errors };
  }

  function updateReviewCount() {
    const el = $('rvCount');
    if (!el) return;
    const { records, errors } = collectReview();
    el.textContent = '按当前选项可导入 ' + records.length + ' 条考试'
      + (errors ? '（' + errors + ' 行/列信息不足，将被跳过）' : '');
    const btn = $('rvConfirm');
    if (btn) {
      btn.disabled = records.length === 0;
      if (records.length === 0) btn.setAttribute('disabled', '');
      else btn.removeAttribute('disabled');
    }
  }

  /* ---------- 确认导入（追加到现有日程） ---------- */
  if (confirmBtn) confirmBtn.addEventListener('click', () => {
    const res = buildRecords();
    if (!res.records.length) { mdui.snackbar({ message: '没有可导入的记录' }); return; }
    const list = getExams();
    res.records.forEach(x => {
      list.push({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        name: x.name, start: x.start, end: x.end
      });
    });
    saveExams(list);
    mdui.snackbar({ message: '已导入 ' + res.records.length + ' 条考试日程' });
    cfg.hidden = true;
    rawMatrix = []; fieldMap = []; parsedRecords = [];
    setMsg(parseMsg, '');
    fileInput && (fileInput.value = '');
    if (fileNameEl) fileNameEl.textContent = '未选择文件';
    render();
    // 让“按天添加”视图立即显示刚导入的考试
    if (typeof window.refreshExamDays === 'function') window.refreshExamDays();
  });

  /* ---------- 审阅对话框：用户手动确认导入（程序绝不自动确认） ---------- */
  const rvDialog = $('tableReviewDialog');
  const rvCancelBtn = $('rvCancel'), rvConfirmBtn = $('rvConfirm');
  if (rvCancelBtn) rvCancelBtn.addEventListener('click', () => {
    if (rvDialog) rvDialog.open = false;
  });
  // 顶层方向 / 表头选项：方向决定哪一侧 dropdown 被禁用，并重新预填字段
  const rvOriSeg = $('rvOrientation'), rvHeaderEl = $('rvHeader');
  if (rvOriSeg) rvOriSeg.addEventListener('change', () => applyReviewOrientation(true));
  if (rvHeaderEl) rvHeaderEl.addEventListener('change', () => {
    syncLegacyConfigFromReview();
    updateReviewCount();
  });
  if (rvConfirmBtn) rvConfirmBtn.addEventListener('click', () => {
    const res = collectReview();
    if (!res.records.length) { mdui.snackbar({ message: '请在可用一侧指定字段，或调整表格方向，生成至少一条记录' }); return; }
    const list = getExams();
    res.records.forEach(x => {
      list.push({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        name: x.name, start: x.start, end: x.end
      });
    });
    saveExams(list);
    mdui.snackbar({ message: '已导入 ' + res.records.length + ' 条考试日程' });
    if (rvDialog) rvDialog.open = false;
    cfg.hidden = true;
    rawMatrix = []; fieldMap = []; parsedRecords = [];
    setMsg(parseMsg, '');
    fileInput && (fileInput.value = '');
    if (fileNameEl) fileNameEl.textContent = '未选择文件';
    render();
    if (typeof window.refreshExamDays === 'function') window.refreshExamDays();
  });

  if (fileInput) fileInput.addEventListener('change', () => {
    const f = fileInput.files && fileInput.files[0];
    if (fileNameEl) fileNameEl.textContent = f ? f.name : '未选择文件';
    setMsg(parseMsg, '');
    // 选定文件即自动解析并弹出审阅对话框
    if (f) runParse(f);
  });

  /* ---------- 拖动文件导入（仅计划管理页） + 涟漪动画 ---------- */
  const planOverlay = $('planPageOverlay');
  const dropRipple = $('dropRipple');
  const dropRippleMask = $('dropRippleMask');
  const dropCursorGlow = $('dropCursorGlow');

  function isPlanVisible() {
    return !!(planOverlay && planOverlay.classList.contains('active') &&
      planOverlay.getAttribute('aria-hidden') !== 'true');
  }

  let rippleDragDepth = 0, ripplePhase = 'idle', rippleRaf = 0;
  let rippleCX = 0, rippleCY = 0, rippleR = 0;
  let rippleStartR = 0, rippleStartCX = 0, rippleStartCY = 0;
  let rippleTargetX = 0, rippleTargetY = 0, rippleStartTime = 0;
  let glowTimer = null, rippleDelayTimer = null;
  let lastDragX = 0, lastDragY = 0, lastDragT = 0;
  let velocityX = 0, velocityY = 0;
  const VELOCITY_SMOOTH = 0.5, MIN_SPEED = 150;
  const RIPPLE_DELAY_MS = 80, RIPPLE_EXPAND_MS = 720;
  const RIPPLE_SHRINK_MS = 520, RIPPLE_COLLAPSE_MS = 640, GLOW_DELAY_MS = 100;
  const EDGE_FEATHER = 2;

  function resetVelocity() { velocityX = 0; velocityY = 0; lastDragT = 0; }
  function rippleMaxRadius(x, y) {
    const w = window.innerWidth, h = window.innerHeight;
    return Math.max(
      Math.hypot(x, y), Math.hypot(w - x, y),
      Math.hypot(x, h - y), Math.hypot(w - x, h - y)
    );
  }
  function easeOutExpo(t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); }
  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  let rippleLastClip = '', rippleLastMask = '';
  function applyRippleMask() {
    if (!dropRippleMask) return;
    const r = Math.max(0, rippleR);

    // 松手收尾：反向涟漪。深色蒙版保持铺满，但从中挖出随松手点长大的透明圆，
    // 圆内变清晰、圆外仍是深色；不是再扩散一次同色圆。
    if (ripplePhase === 'collapse') {
      const grad = `radial-gradient(circle at ${rippleCX}px ${rippleCY}px,`
        + ` transparent 0px, transparent ${r}px, #000 ${r + EDGE_FEATHER}px)`;
      if (grad === rippleLastMask) return;
      rippleLastMask = grad;
      rippleLastClip = '';
      dropRippleMask.style.clipPath = 'none';
      dropRippleMask.style.webkitMaskImage = grad;
      dropRippleMask.style.maskImage = grad;
      return;
    }

    // 进入/拖动/离开阶段：正向 clip，深色圆从指针处扩散或收回
    if (rippleLastMask) {
      rippleLastMask = '';
      rippleLastClip = '';
      dropRippleMask.style.webkitMaskImage = '';
      dropRippleMask.style.maskImage = '';
    }
    const clip = `circle(${r}px at ${rippleCX}px ${rippleCY}px)`;
    if (clip === rippleLastClip) return;
    rippleLastClip = clip;
    dropRippleMask.style.clipPath = clip;
  }
  function resetRipple() {
    ripplePhase = 'idle'; rippleRaf = 0; rippleStartTime = 0;
    rippleLastClip = ''; rippleLastMask = '';
    if (dropRippleMask) {
      dropRippleMask.style.clipPath = '';
      dropRippleMask.style.webkitMaskImage = '';
      dropRippleMask.style.maskImage = '';
    }
    if (dropRipple) dropRipple.classList.remove('visible', 'covered');
  }
  function rippleLoop(ts) {
    if (ripplePhase === 'idle') { rippleRaf = 0; rippleStartTime = 0; return; }
    if (!rippleStartTime) rippleStartTime = ts;
    const elapsed = ts - rippleStartTime;
    if (ripplePhase === 'expand') {
      const t = Math.min(1, elapsed / RIPPLE_EXPAND_MS);
      rippleR = easeOutExpo(t) * (rippleMaxRadius(rippleCX, rippleCY) + 60);
      applyRippleMask();
      if (t >= 1) { ripplePhase = 'hold'; rippleRaf = 0; rippleStartTime = 0; return; }
    } else if (ripplePhase === 'hold') {
      rippleRaf = 0; return;
    } else if (ripplePhase === 'shrink') {
      const t = Math.min(1, elapsed / RIPPLE_SHRINK_MS);
      const eased = easeInOutCubic(t);
      rippleCX = rippleStartCX + (rippleTargetX - rippleStartCX) * eased;
      rippleCY = rippleStartCY + (rippleTargetY - rippleStartCY) * eased;
      rippleR = rippleStartR * (1 - eased);
      applyRippleMask();
      if (t >= 1) { resetRipple(); return; }
    } else if (ripplePhase === 'collapse') {
      const maxR = rippleMaxRadius(rippleCX, rippleCY) + 90;
      const t = Math.min(1, elapsed / RIPPLE_COLLAPSE_MS);
      rippleR = easeOutExpo(t) * maxR;
      applyRippleMask();
      if (t >= 1) { resetRipple(); return; }
    }
    rippleRaf = requestAnimationFrame(rippleLoop);
  }
  function startRippleExpand(x, y) {
    if (glowTimer) { clearTimeout(glowTimer); glowTimer = null; }
    ripplePhase = 'expand';
    rippleCX = x; rippleCY = y; rippleR = 0; rippleStartTime = 0; rippleLastClip = '';
    lastDragX = x; lastDragY = y; resetVelocity();
    if (dropRipple) {
      dropRipple.classList.add('visible');
      dropRipple.classList.remove('covered');
    }
    if (dropCursorGlow) {
      dropCursorGlow.style.left = x + 'px';
      dropCursorGlow.style.top = y + 'px';
    }
    applyRippleMask();
    if (!rippleRaf) rippleRaf = requestAnimationFrame(rippleLoop);
    glowTimer = setTimeout(() => {
      glowTimer = null;
      if ((ripplePhase === 'expand' || ripplePhase === 'hold') && dropRipple) {
        dropRipple.classList.add('covered');
      }
    }, GLOW_DELAY_MS);
  }
  function updateRippleCursor(x, y) {
    if ((ripplePhase === 'expand' || ripplePhase === 'hold') && dropCursorGlow) {
      dropCursorGlow.style.left = x + 'px';
      dropCursorGlow.style.top = y + 'px';
    }
  }
  function startRippleShrink() {
    if (ripplePhase === 'idle') { if (dropRipple) dropRipple.classList.remove('visible', 'covered'); return; }
    if (glowTimer) { clearTimeout(glowTimer); glowTimer = null; }
    rippleStartCX = rippleCX; rippleStartCY = rippleCY; rippleStartR = rippleR;
    let ux = 0, uy = 0, hasDir = false;
    const speed = Math.hypot(velocityX, velocityY);
    if (speed >= MIN_SPEED) { ux = velocityX / speed; uy = velocityY / speed; hasDir = true; }
    if (!hasDir) {
      const dx = lastDragX - rippleStartCX, dy = lastDragY - rippleStartCY;
      const len = Math.hypot(dx, dy);
      if (len >= 8) { ux = dx / len; uy = dy / len; hasDir = true; }
    }
    if (!hasDir) {
      const w = window.innerWidth, h = window.innerHeight;
      const dL = lastDragX, dR = w - lastDragX, dT = lastDragY, dB = h - lastDragY;
      const minD = Math.min(dL, dR, dT, dB);
      if (minD === dL) { ux = -1; uy = 0; } else if (minD === dR) { ux = 1; uy = 0; }
      else if (minD === dT) { ux = 0; uy = -1; } else { ux = 0; uy = 1; }
    }
    const screenDiag = Math.hypot(window.innerWidth, window.innerHeight);
    const slideDist = Math.max(screenDiag * 0.5, rippleStartR * 0.8, 200);
    rippleTargetX = rippleStartCX + ux * slideDist;
    rippleTargetY = rippleStartCY + uy * slideDist;
    ripplePhase = 'shrink'; rippleStartTime = 0;
    if (dropRipple) dropRipple.classList.remove('covered');
    applyRippleMask();
    if (!rippleRaf) rippleRaf = requestAnimationFrame(rippleLoop);
  }
  function startRippleCollapse(x, y) {
    if (ripplePhase === 'idle') { if (dropRipple) dropRipple.classList.remove('visible', 'covered'); return; }
    if (glowTimer) { clearTimeout(glowTimer); glowTimer = null; }
    ripplePhase = 'collapse'; rippleCX = x; rippleCY = y; rippleR = 0;
    rippleStartTime = 0; rippleLastClip = ''; rippleLastMask = '';
    if (dropRipple) dropRipple.classList.remove('covered');
    applyRippleMask();
    if (!rippleRaf) rippleRaf = requestAnimationFrame(rippleLoop);
  }
  function isFileDrag(e) {
    const dt = e.dataTransfer;
    if (!dt || !dt.types) return false;
    for (let i = 0; i < dt.types.length; i++) if (dt.types[i] === 'Files') return true;
    return false;
  }

  window.addEventListener('dragenter', (e) => {
    if (!isFileDrag(e)) return;
    if (!isPlanVisible()) { e.preventDefault(); return; }
    e.preventDefault();
    rippleDragDepth++;
    if (rippleDragDepth === 1) {
      const startX = e.clientX, startY = e.clientY;
      if (rippleDelayTimer) clearTimeout(rippleDelayTimer);
      rippleDelayTimer = setTimeout(() => {
        rippleDelayTimer = null;
        if (isPlanVisible()) startRippleExpand(startX, startY);
      }, RIPPLE_DELAY_MS);
    }
  });
  window.addEventListener('dragover', (e) => {
    if (!isFileDrag(e)) return;
    if (!isPlanVisible()) { e.preventDefault(); return; }
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    const now = performance.now();
    if (lastDragT > 0) {
      const dt = (now - lastDragT) / 1000;
      if (dt > 0.001 && dt < 0.3) {
        velocityX = velocityX * VELOCITY_SMOOTH + ((e.clientX - lastDragX) / dt) * (1 - VELOCITY_SMOOTH);
        velocityY = velocityY * VELOCITY_SMOOTH + ((e.clientY - lastDragY) / dt) * (1 - VELOCITY_SMOOTH);
      }
    }
    lastDragT = now; lastDragX = e.clientX; lastDragY = e.clientY;
    updateRippleCursor(e.clientX, e.clientY);
  });
  window.addEventListener('dragleave', (e) => {
    if (!isFileDrag(e)) return;
    if (!isPlanVisible()) { e.preventDefault(); return; }
    rippleDragDepth = Math.max(0, rippleDragDepth - 1);
    if (rippleDragDepth === 0) {
      if (rippleDelayTimer) { clearTimeout(rippleDelayTimer); rippleDelayTimer = null; return; }
      startRippleShrink();
    }
  });
  window.addEventListener('drop', (e) => {
    if (!isFileDrag(e)) return;
    if (!isPlanVisible()) { e.preventDefault(); return; }
    e.preventDefault();
    rippleDragDepth = 0;
    if (rippleDelayTimer) { clearTimeout(rippleDelayTimer); rippleDelayTimer = null; }
    startRippleCollapse(e.clientX, e.clientY);

    const files = e.dataTransfer && e.dataTransfer.files;
    const file = files && files[0];
    if (!file) return;
    // 扩展名/体积校验与 snackbar 提示统一由 runParse 处理
    if (fileNameEl) fileNameEl.textContent = file.name;
    setMsg(parseMsg, '');
    // 延迟到涟漪收尾动画结束再弹审阅对话框
    runParse(file, 700);
  });
  window.addEventListener('resize', () => {
    if (ripplePhase === 'expand' || ripplePhase === 'hold') {
      rippleR = rippleMaxRadius(rippleCX, rippleCY) + 60;
      applyRippleMask();
    }
  });
})();


/* =========================================================
   看板模式：考试 / 晚自习
   - 两种模式互不干涉：考试数据仍存 exam_schedule_v2，
     晚自习配置单独存 evening_study_config_v1
   - 共用同一套首页倒计时 DOM 与焦点大时钟界面，只切换数据源与文案
   ========================================================= */
(function initBoardMode() {
  const MODE_KEY = 'board_start_mode';
  const STUDY_KEY = 'evening_study_config_v1';
  /* 默认：周一至周四，2 节，18:50-20:20(90min) + 10min + 20:30-21:50(80min) */
  const STUDY_DEFAULT = {
    days: [1, 2, 3, 4], start: '18:50', periods: 2,
    durations: [90, 80], breaks: [10]
  };

  function normalizeMode(v) { return v === 'study' ? 'study' : 'exam'; }
  function getMode() {
    try { return normalizeMode(localStorage.getItem(MODE_KEY)); } catch { return 'exam'; }
  }
  function isStudyMode() { return getMode() === 'study'; }
  window.chronpanelGetMode = getMode;
  window.chronpanelIsStudyMode = isStudyMode;

  function boundedNum(v, def, min, max) {
    if (v === null || v === undefined || v === '') return def;
    const n = Number(v);
    return Number.isFinite(n) && n >= min && n <= max ? Math.round(n) : def;
  }
  function getStudyConfig() {
    let cfg = null;
    try { cfg = JSON.parse(localStorage.getItem(STUDY_KEY)); } catch {}
    const out = {
      days: STUDY_DEFAULT.days.slice(), start: STUDY_DEFAULT.start,
      periods: STUDY_DEFAULT.periods,
      durations: STUDY_DEFAULT.durations.slice(), breaks: STUDY_DEFAULT.breaks.slice()
    };
    if (cfg && typeof cfg === 'object') {
      if (Array.isArray(cfg.days)) {
        out.days = cfg.days.filter(d => Number.isInteger(d) && d >= 0 && d <= 6);
      }
      if (/^\d{1,2}:\d{2}$/.test(cfg.start || '')) out.start = cfg.start;
      out.periods = boundedNum(cfg.periods, out.periods, 1, 8);
      const list = (raw, def, min, max, count) => {
        const src = Array.isArray(raw) ? raw : [raw];
        const arr = [];
        for (let i = 0; i < count; i++) {
          arr.push(boundedNum(src[i], def[Math.min(i, def.length - 1)], min, max));
        }
        return arr;
      };
      /* 兼容早期单值写法 duration / breakMinutes */
      out.durations = list(cfg.durations || cfg.duration, STUDY_DEFAULT.durations, 1, 300, out.periods);
      out.breaks = list(cfg.breaks || cfg.breakMinutes, STUDY_DEFAULT.breaks, 0, 60, Math.max(0, out.periods - 1));
    }
    return out;
  }
  function saveStudyConfig(cfg) {
    try { localStorage.setItem(STUDY_KEY, JSON.stringify(cfg)); } catch {}
  }

  function hm(date) { return pad(date.getHours()) + ':' + pad(date.getMinutes()); }
  function localDT(date) {
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate())
      + 'T' + hm(date);
  }
  /* 由配置推导各节与课间的时间轴：课间自动填充在相邻两节之间 */
  function buildStudySegments(cfg, day) {
    const bits = String(cfg.start).split(':');
    const cursor = new Date(day);
    cursor.setHours(Number(bits[0]) || 0, Number(bits[1]) || 0, 0, 0);
    const segs = [];
    for (let i = 1; i <= cfg.periods; i++) {
      const startMs = cursor.getTime();
      const endMs = startMs + cfg.durations[i - 1] * 60000;
      segs.push({
        id: 'p' + i, type: 'period', index: i, name: '第' + i + '节',
        startMs, endMs, start: localDT(new Date(startMs)), end: localDT(new Date(endMs))
      });
      cursor.setTime(endMs);
      const breakMinutes = cfg.breaks[i - 1] || 0;
      if (i < cfg.periods && breakMinutes > 0) {
        const bs = cursor.getTime();
        const be = bs + breakMinutes * 60000;
        segs.push({
          id: 'b' + i, type: 'break', index: i, name: '课间休息',
          startMs: bs, endMs: be, start: localDT(new Date(bs)), end: localDT(new Date(be))
        });
        cursor.setTime(be);
      }
    }
    return segs;
  }
  /* 找当前或下一个尚未结束的节/课间；当天未启用则顺延到下一个启用日 */
  function getStudyTarget(now) {
    const cfg = getStudyConfig();
    const base = new Date(now); base.setHours(0, 0, 0, 0);
    for (let offset = 0; offset <= 7; offset++) {
      const day = new Date(base);
      day.setDate(base.getDate() + offset);
      if (cfg.days.indexOf(day.getDay()) < 0) continue;
      const segments = buildStudySegments(cfg, day);
      for (const seg of segments) {
        if (seg.endMs > now) return { cfg, day, segments, target: seg };
      }
    }
    return { cfg, day: null, segments: [], target: null };
  }
  window.chronpanelStudyTarget = getStudyTarget;

  /* 首页倒计时：复用 renderMain 的同一批 DOM */
  function renderStudyMain(now) {
    const mainName = document.getElementById('mainName');
    const mainLabel = document.getElementById('mainLabel');
    const status = document.getElementById('status');
    if (!mainName || !mainLabel || !status) return;
    const nums = ['cdA', 'cdB', 'cdC', 'cdD'].map(id => document.getElementById(id));
    const units = ['cdAT', 'cdBT', 'cdCT', 'cdDT'].map(id => document.getElementById(id));
    if (nums.some(e => !e) || units.some(e => !e)) return;

    const { target } = getStudyTarget(now);
    if (!target) {
      mainName.textContent = '暂无晚自习安排';
      mainName.className = 'main-name waiting';
      mainLabel.textContent = '当前状态';
      status.textContent = '请设置晚自习';
      status.className = 'status';
      nums[0].textContent = '0';
      nums[1].textContent = nums[2].textContent = nums[3].textContent = '00';
      ['天', '时', '分', '秒'].forEach((t, i) => { units[i].textContent = t; });
      nums.forEach(e => { e.className = 'cd-num'; });
      setExamProgress('examProgress', 'examProgressText', null, now);
      return;
    }

    const phase = getPhase(target.startMs, target.endMs, now);
    mainName.textContent = target.name;
    mainName.className = 'main-name ' + phase;
    const p = diffParts(phase === 'waiting' ? target.startMs - now : target.endMs - now);
    nums[0].textContent = p.days;
    nums[1].textContent = pad(p.hrs);
    nums[2].textContent = pad(p.mins);
    nums[3].textContent = pad(p.secs);
    ['天', '时', '分', '秒'].forEach((t, i) => { units[i].textContent = t; });
    const urgent = p.days === 0 && p.hrs === 0 && p.mins < 30;
    nums.forEach(e => { e.className = 'cd-num ' + phase + (urgent ? ' urgent' : ''); });

    if (phase === 'waiting') {
      mainLabel.textContent = (target.type === 'period' && target.index === 1)
        ? '距离晚自习开始' : '距离下一节开始';
      status.textContent = '晚自习倒计时中';
      status.className = 'status waiting';
    } else {
      mainLabel.textContent = target.type === 'break' ? '距离课间休息结束' : '距离本节结束';
      status.textContent = target.type === 'break' ? '课间休息中' : '晚自习进行中，剩余时间';
      status.className = 'status running';
    }
    setExamProgress('examProgress', 'examProgressText', target, now);
  }
  window.chronpanelRenderStudyMain = renderStudyMain;

  function syncWidgetLabels() {
    const labels = isStudyMode()
      ? { subject: '当前节次', range: '晚自习时间段', next: '下一节次', clock: '当前时间' }
      : { subject: '当前科目', range: '考试时间段', next: '下一科目', clock: '当前时间' };
    document.querySelectorAll('#widgetChips mdui-chip').forEach(chip => {
      const text = labels[chip.dataset.widget];
      if (text) chip.textContent = text;
    });
  }

  function applyMode(mode) {
    const m = normalizeMode(mode);
    const study = m === 'study';
    document.body.classList.toggle('mode-study', study);
    const title = study ? '晚自习看板' : '考试看板';
    const appTitle = document.getElementById('appTitle');
    if (appTitle) appTitle.textContent = title;
    /* 浏览器标签标题固定为 Chronpanel 时间看板，不随看板模式变化 */
    const cardTitle = document.getElementById('homeCardTitle');
    if (cardTitle) cardTitle.textContent = study ? '晚自习倒计时时钟' : '考试倒计时时钟';
    const homeCaption = document.getElementById('homeProgressCaptionText');
    if (homeCaption) homeCaption.textContent = study ? '晚自习进度' : '考试进度';
    const focusCaption = document.getElementById('focusProgressCaptionText');
    if (focusCaption) focusCaption.textContent = study ? '晚自习进度' : '考试进度';

    const planBtn = document.getElementById('openPlanBtn');
    const studyBtn = document.getElementById('openStudyBtn');
    if (planBtn) {
      planBtn.setAttribute('aria-disabled', String(study));
      planBtn.title = study ? '考试计划（当前为晚自习模式）' : '编辑考试计划';
    }
    if (studyBtn) {
      studyBtn.setAttribute('aria-disabled', String(!study));
      studyBtn.title = study ? '编辑晚自习计划' : '晚自习计划（当前为考试模式）';
    }
    const settingSeg = document.getElementById('boardModeSegmented');
    if (settingSeg && settingSeg.value !== m) settingSeg.value = m;

    syncWidgetLabels();
    if (typeof refreshStudyUI === 'function') refreshStudyUI();
    if (typeof render === 'function') render();
    if (typeof updateWidgetPreview === 'function') updateWidgetPreview(Date.now());
  }
  window.chronpanelApplyMode = applyMode;

  function setMode(mode) {
    const m = normalizeMode(mode);
    try { localStorage.setItem(MODE_KEY, m); } catch {}
    applyMode(m);
  }
  window.chronpanelSetMode = setMode;

  /* 模式选择对话框：首次进入必须选择；由禁用按钮触发时允许关闭 */
  const modeDialog = document.getElementById('modeDialog');
  const modeSegmented = document.getElementById('modeSegmented');
  const modeConfirm = document.getElementById('modeConfirmBtn');
  function openModeDialog(firstRun) {
    if (!modeDialog) return;
    modeDialog.closeOnEsc = !firstRun;
    modeDialog.closeOnOverlayClick = !firstRun;
    const title = document.getElementById('modeDialogTitle');
    const desc = document.getElementById('modeDialogDesc');
    if (title) title.textContent = firstRun ? '选择看板模式' : '请设定当前看板模式';
    if (desc) desc.textContent = firstRun
      ? '首次使用，请选择以后打开网页时优先使用的模式。'
      : '当前看板模式与要设置的内容不匹配，请选择要使用的模式。';
    if (modeSegmented) modeSegmented.value = firstRun ? '' : getMode();
    modeDialog.open = true;
  }
  window.chronpanelOpenModeDialog = openModeDialog;

  if (modeConfirm) modeConfirm.addEventListener('click', () => {
    const v = modeSegmented && modeSegmented.value;
    if (v !== 'exam' && v !== 'study') {
      mdui.snackbar({ message: '请先选择模式' });
      return;
    }
    setMode(v);
    modeDialog.closeOnEsc = true;
    modeDialog.closeOnOverlayClick = true;
    modeDialog.open = false;
    mdui.snackbar({ message: (v === 'study' ? '晚自习' : '考试') + '模式已启用' });
  });

  const settingSeg = document.getElementById('boardModeSegmented');
  if (settingSeg) settingSeg.addEventListener('change', (e) => {
    const v = e.target.value;
    /* applyMode() 回填分段按钮时也会触发 change；值未变则忽略，避免首次访问
       就写入 localStorage 导致下次不再弹出模式选择对话框。 */
    if ((v === 'exam' || v === 'study') && v !== getMode()) {
      setMode(v);
      mdui.snackbar({ message: '打开网页时优先进入：' + (v === 'study' ? '晚自习' : '考试') });
    }
  });

  /* 底栏：非当前模式的计划按钮视觉禁用；点击仍可弹出模式切换对话框。
     使用捕获阶段，确保在一镜到底的冒泡点击处理之前拦截。 */
  function guardPlanButton(btn, requiredMode) {
    if (!btn) return;
    btn.addEventListener('click', (e) => {
      if (getMode() !== requiredMode) {
        e.preventDefault();
        e.stopImmediatePropagation();
        openModeDialog(false);
      }
    }, true);
  }
  guardPlanButton(document.getElementById('openPlanBtn'), 'exam');
  guardPlanButton(document.getElementById('openStudyBtn'), 'study');

  const studyBtn = document.getElementById('openStudyBtn');
  if (studyBtn) studyBtn.addEventListener('click', () => {
    if (typeof isSettingsOpen === 'function' && isSettingsOpen()) setView('home');
    refreshStudyUI();
    if (window.chronpanelNavigate) window.chronpanelNavigate('plan');
    else if (window.morphOpen) window.morphOpen();
  });
  const studyCloseBtn = document.getElementById('studyPlanCloseBtn');
  if (studyCloseBtn) studyCloseBtn.addEventListener('click', () => {
    if (window.chronpanelNavigate) window.chronpanelNavigate('main');
    else if (window.morphClose) window.morphClose();
  });

  /* 晚自习设定界面 */
  const dayChips = Array.from(document.querySelectorAll('#studyDayChips mdui-chip'));
  const startInput = document.getElementById('studyStartInput');
  const periodsInput = document.getElementById('studyPeriodsInput');
  const durationsBox = document.getElementById('studyDurations');
  const breaksBox = document.getElementById('studyBreaks');
  const timeline = document.getElementById('studyTimeline');

  function renderStudyTimeline(cfg) {
    if (!timeline) return;
    const day = new Date(); day.setHours(0, 0, 0, 0);
    const segs = buildStudySegments(cfg, day);
    if (!segs.length) {
      timeline.innerHTML = '<div class="study-timeline-row">未启用任何日期</div>';
      return;
    }
    timeline.innerHTML = segs.map(s => {
      const cls = s.type === 'break' ? ' break' : '';
      return '<div class="study-timeline-row' + cls + '">'
        + '<span class="study-timeline-label">' + escapeHtml(s.name) + '</span>'
        + '<span class="study-timeline-time">' + hm(new Date(s.startMs)) + ' — ' + hm(new Date(s.endMs)) + '</span>'
        + '<span class="study-timeline-dur">' + Math.round((s.endMs - s.startMs) / 60000) + ' 分钟</span>'
        + '</div>';
    }).join('');
  }

  /* 节数与课间数变化时自动重建输入项：N 节 -> N 个时长 + N-1 个课间 */
  function renderDurationInputs(cfg) {
    if (durationsBox) {
      durationsBox.innerHTML = cfg.durations.map((m, i) =>
        '<mdui-text-field class="study-dur-input" data-kind="duration" data-index="' + i + '"'
        + ' label="第' + (i + 1) + '节时长" variant="outlined" type="number" min="1" max="300" value="' + m + '"></mdui-text-field>'
      ).join('');
    }
    if (breaksBox) {
      breaksBox.innerHTML = cfg.periods <= 1
        ? '<div class="settings-desc">仅 1 节，无需设置课间休息。</div>'
        : cfg.breaks.map((m, i) =>
            '<mdui-text-field class="study-dur-input" data-kind="break" data-index="' + i + '"'
            + ' label="第' + (i + 1) + '次课间" variant="outlined" type="number" min="0" max="60" value="' + m + '"></mdui-text-field>'
          ).join('');
    }
    document.querySelectorAll('.study-dur-input').forEach(input => {
      input.addEventListener('change', commitStudyConfig);
    });
  }

  function refreshStudyUI() {
    const cfg = getStudyConfig();
    dayChips.forEach(chip => {
      chip.selected = cfg.days.indexOf(Number(chip.dataset.day)) >= 0;
    });
    if (startInput) startInput.value = cfg.start;
    if (periodsInput) periodsInput.value = String(cfg.periods);
    renderDurationInputs(cfg);
    renderStudyTimeline(cfg);
  }

  function commitStudyConfig() {
    const cfg = getStudyConfig();
    cfg.days = dayChips.filter(c => c.selected).map(c => Number(c.dataset.day)).sort((a, b) => a - b);
    if (startInput && /^\d{1,2}:\d{2}$/.test(startInput.value || '')) cfg.start = startInput.value;
    const nextPeriods = boundedNum(periodsInput && periodsInput.value, cfg.periods, 1, 8);
    const periodChanged = nextPeriods !== cfg.periods;
    cfg.periods = nextPeriods;
    while (cfg.durations.length < cfg.periods) {
      cfg.durations.push(cfg.durations[cfg.durations.length - 1] || 90);
    }
    cfg.durations = cfg.durations.slice(0, cfg.periods);
    while (cfg.breaks.length < cfg.periods - 1) {
      cfg.breaks.push(cfg.breaks.length ? cfg.breaks[cfg.breaks.length - 1] : 10);
    }
    cfg.breaks = cfg.breaks.slice(0, Math.max(0, cfg.periods - 1));

    /* 节数刚变化时，DOM 里的输入项还是旧数量，先以补齐后的数组为准 */
    if (!periodChanged) {
      const durInputs = Array.from(document.querySelectorAll('#studyDurations .study-dur-input'));
      if (durInputs.length) {
        cfg.durations = durInputs.map(input => boundedNum(input.value, 90, 1, 300));
      }
      const breakInputs = Array.from(document.querySelectorAll('#studyBreaks .study-dur-input'));
      cfg.breaks = breakInputs.length
        ? breakInputs.map(input => boundedNum(input.value, 10, 0, 60))
        : [];
    }

    saveStudyConfig(cfg);
    refreshStudyUI();
    render();
    if (focusMode.active) renderFocus(Date.now());
  }

  dayChips.forEach(chip => chip.addEventListener('change', commitStudyConfig));
  [startInput, periodsInput].forEach(input => {
    if (input) input.addEventListener('change', commitStudyConfig);
  });

  /* 初始化：先恢复界面状态，首次访问再弹出模式选择 */
  refreshStudyUI();
  let savedMode = null;
  try { savedMode = localStorage.getItem(MODE_KEY); } catch {}
  applyMode(savedMode === 'study' ? 'study' : 'exam');
  if (savedMode !== 'exam' && savedMode !== 'study') openModeDialog(true);
})();

/* =========================================================
   定时更新
   ========================================================= */
setInterval(() => {
  updateClock();
  render();
}, 1000);
updateClock();
render();

if (window.customElements && customElements.whenDefined) {
  Promise.allSettled([
    customElements.whenDefined('mdui-button'),
    customElements.whenDefined('mdui-button-icon'),
    customElements.whenDefined('mdui-text-field'),
    customElements.whenDefined('mdui-select'),
    customElements.whenDefined('mdui-menu-item'),
    customElements.whenDefined('mdui-dialog'),
    customElements.whenDefined('mdui-top-app-bar')
  ]).then(() => {
    requestAnimationFrame(() => render());
  });
}

/* =========================================================
   分天管理：日期卡在前 + 科目小卡堆叠在后 + 侧边栏管理当天科目
   视觉/交互参考 AstroBox 创作者主页「合集」的卡片堆叠：
   卡片错层、轻微旋转、悬停/激活时向后展开；动画只改 transform / opacity。
   ========================================================= */
(function initExamDays() {
  const examDays = document.getElementById('examDays');
  if (!examDays) return;

  const BASE_SUBJECTS = [
    ['语文', '语'], ['数学', '数'], ['英语', '英'],
    ['物理', '物'], ['化学', '化'], ['生物', '生'],
    ['政治', '政'], ['历史', '史'], ['地理', '地']
  ];

  const drawer = document.getElementById('daySubjectDrawer');
  const scrim = document.getElementById('dayDrawerScrim');
  const drawerDate = document.getElementById('dayDrawerDate');
  const drawerList = document.getElementById('dayDrawerList');
  const drawerEditor = document.getElementById('dayDrawerEditor');
  const drawerAddBtn = document.getElementById('drawerAddSubjectBtn');
  let activeDayId = null;
  let highlightExamId = null;

  function dayLocalDateString(date) {
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }
  function dayExamDateString(exam) {
    const date = new Date(exam.start);
    return Number.isNaN(date.getTime()) ? '' : dayLocalDateString(date);
  }
  function createExamDayRecord(date) {
    return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), date };
  }
  function formatDayExamTime(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : pad(date.getHours()) + ':' + pad(date.getMinutes());
  }
  function getDaySubjects() {
    const stored = (typeof getStoredCustomSubjects === 'function') ? getStoredCustomSubjects() : [];
    return BASE_SUBJECTS.concat(stored.map(name => [name, (name || '科').slice(0, 1)]));
  }
  function subjectGridHtml() {
    return getDaySubjects().map(([name, label]) =>
      `<button class="subject-grid-button" type="button" data-subject="${escapeHtml(name)}">${escapeHtml(label)}</button>`
    ).join('');
  }
  function subjectLabel(name) {
    const found = getDaySubjects().find(item => item[0] === name);
    return found ? found[1] : (name || '科').slice(0, 1);
  }
  if (drawer) {
    const grid = drawer.querySelector('.subject-grid');
    if (grid) grid.innerHTML = subjectGridHtml();
  }

  // 九宫格 fixed 定位：锚定到当前 picker，浮出滚动容器之外
  function positionSubjectDropdown(picker, dropdown) {
    if (!picker || !dropdown) return;
    const rect = picker.getBoundingClientRect();
    const width = Math.max(rect.width, 260);
    const left = Math.min(Math.max(rect.left, 8), Math.max(8, window.innerWidth - width - 8));
    dropdown.style.setProperty('--dd-width', width + 'px');
    dropdown.style.setProperty('--dd-left', left + 'px');
    const wasOpen = dropdown.classList.contains('open');
    if (!wasOpen) dropdown.classList.add('open');
    const h = dropdown.offsetHeight;
    let top = rect.bottom + 6;
    if (top + h > window.innerHeight - 8) {
      const above = rect.top - h - 6;
      top = above > 8 ? above : Math.max(8, window.innerHeight - h - 8);
    }
    dropdown.style.setProperty('--dd-top', Math.max(8, top) + 'px');
    if (!wasOpen) dropdown.classList.remove('open');
  }
  function repositionOpenDropdowns() {
    document.querySelectorAll('.subject-dropdown.open').forEach(dd => {
      const picker = dd.parentElement.querySelector('.subject-picker');
      if (picker) positionSubjectDropdown(picker, dd);
    });
  }
  function toggleSubjectPicker(picker) {
    const dropdown = picker.parentElement.querySelector('.subject-dropdown');
    if (!dropdown) return;
    const shouldOpen = !dropdown.classList.contains('open');
    document.querySelectorAll('.subject-dropdown').forEach(item => item.classList.remove('open'));
    if (shouldOpen) {
      dropdown.querySelectorAll('.subject-grid-button').forEach(btn => {
        btn.classList.toggle('selected', btn.dataset.subject === picker.dataset.subject);
      });
      positionSubjectDropdown(picker, dropdown);
      dropdown.classList.add('open');
    }
  }

  function getDayExams(day) {
    return getExams()
      .filter(exam => dayExamDateString(exam) === day.date)
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  }
  function smallCardHtml(exam, index) {
    const i = Math.min(index, 4);
    const highlighted = String(exam.id) === highlightExamId ? ' highlight' : '';
    return `<button type="button" class="stack-subject-card${highlighted}" style="--i:${i}; z-index:${40 - i}" data-exam-id="${escapeHtml(String(exam.id))}">
      <span class="stack-subject-badge">${escapeHtml(subjectLabel(exam.name))}</span>
      <span class="stack-subject-info">
        <span class="stack-subject-name">${escapeHtml(exam.name)}</span>
        <span class="stack-subject-time">${escapeHtml(formatDayExamTime(exam.start))} — ${escapeHtml(formatDayExamTime(exam.end))}</span>
      </span>
    </button>`;
  }
  function drawerSubjectHtml(exam) {
    const highlighted = String(exam.id) === highlightExamId ? ' highlight' : '';
    return `<div class="drawer-subject${highlighted}" data-exam-id="${escapeHtml(String(exam.id))}">
      <span class="stack-subject-badge">${escapeHtml(subjectLabel(exam.name))}</span>
      <div class="drawer-subject-info">
        <div class="drawer-subject-name">${escapeHtml(exam.name)}</div>
        <div class="drawer-subject-time">${escapeHtml(formatDayExamTime(exam.start))} — ${escapeHtml(formatDayExamTime(exam.end))}</div>
      </div>
      <mdui-button-icon class="day-subject-delete" data-id="${escapeHtml(String(exam.id))}" icon="delete_outline" title="删除科目"></mdui-button-icon>
    </div>`;
  }
  function renderDrawerList(day) {
    if (!drawerList) return;
    const exams = getDayExams(day);
    drawerList.innerHTML = exams.length
      ? exams.map(drawerSubjectHtml).join('')
      : '<div class="empty day-empty">当天暂无科目，点下方按钮添加</div>';
    if (drawerDate) drawerDate.textContent = day.date || '--';
  }
  function renderDaySubjectCards(day) {
    const stack = Array.from(examDays.querySelectorAll('.exam-day-column'))
      .find(item => item.dataset.dayId === day.id);
    if (!stack) return;
    const exams = getDayExams(day);
    const layer = stack.querySelector('.stack-subject-layer');
    if (layer) layer.innerHTML = exams.map(smallCardHtml).join('');
    const count = stack.querySelector('.stack-count');
    if (count) count.textContent = exams.length + ' 个科目';
    if (activeDayId === day.id) renderDrawerList(day);
  }

  function renderExamDays() {
    examDays.innerHTML = examDayRecords.map((day, index) => `
      <div class="exam-day-column exam-day-stack${activeDayId === day.id ? ' drawer-active' : ''}" data-day-id="${escapeHtml(day.id)}">
        <div class="stack-deck">
          <div class="stack-subject-layer"></div>
          <div class="stack-front-card">
            <div class="stack-front-head">
              <span class="stack-front-title">第${index + 1}个考试日</span>
              <mdui-button-icon class="day-delete" data-day-id="${escapeHtml(day.id)}" icon="delete_outline" title="删除该考试日" variant="standard"></mdui-button-icon>
            </div>
            <mdui-text-field class="day-date-input" label="考试日期" variant="outlined" type="date" value="${escapeHtml(day.date)}"></mdui-text-field>
            <div class="stack-front-foot">
              <span class="stack-count">0 个科目</span>
              <mdui-button class="stack-view-btn" variant="text" data-view-day="${escapeHtml(day.id)}">查看全部</mdui-button>
            </div>
            <mdui-button class="day-add-subject" variant="tonal" icon="add">添加科目</mdui-button>
          </div>
        </div>
      </div>
    `).join('')
      + '<mdui-button id="addExamDayBtn" class="add-exam-day-column" variant="tonal" icon="add">增加考试日</mdui-button>';
    examDayRecords.forEach(renderDaySubjectCards);
    if (window.updatePlanColumnScroll) window.updatePlanColumnScroll();
  }

  function openDrawerEditor() {
    if (!drawerEditor || !drawerAddBtn) return;
    drawerEditor.classList.add('open');
    drawerAddBtn.classList.add('is-hidden');
  }
  function closeDrawerEditor() {
    if (!drawerEditor || !drawerAddBtn) return;
    drawerEditor.classList.remove('open');
    drawerAddBtn.classList.remove('is-hidden');
    drawerEditor.querySelectorAll('.day-time-input').forEach(input => { input.value = ''; });
    const picker = drawerEditor.querySelector('.subject-picker');
    if (picker) { picker.dataset.subject = ''; picker.textContent = '选择科目'; }
    const dropdown = drawerEditor.querySelector('.subject-dropdown');
    if (dropdown) dropdown.classList.remove('open');
  }
  function openDrawer(dayId, examId, openEditor) {
    const day = examDayRecords.find(item => item.id === dayId);
    if (!day || !drawer || !scrim) return;
    activeDayId = dayId;
    highlightExamId = examId || null;
    examDays.querySelectorAll('.exam-day-column').forEach(stack => {
      stack.classList.toggle('drawer-active', stack.dataset.dayId === dayId);
    });
    renderDrawerList(day);
    if (openEditor) openDrawerEditor();
    else closeDrawerEditor();
    drawer.classList.add('open');
    scrim.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    scrim.setAttribute('aria-hidden', 'false');
  }
  function closeDrawer() {
    if (!drawer || !scrim) return;
    examDays.querySelectorAll('.exam-day-column.drawer-active').forEach(stack => {
      stack.classList.remove('drawer-active');
    });
    examDays.querySelectorAll('.stack-subject-card.highlight').forEach(card => {
      card.classList.remove('highlight');
    });
    drawer.classList.remove('open');
    scrim.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    scrim.setAttribute('aria-hidden', 'true');
    document.querySelectorAll('.subject-dropdown').forEach(dd => dd.classList.remove('open'));
    closeDrawerEditor();
    activeDayId = null;
    highlightExamId = null;
  }

  function refreshDayRecords() {
    const dates = Array.from(new Set(getExams().map(dayExamDateString).filter(Boolean))).sort();
    examDayRecords = dates.map(createExamDayRecord);
    if (!examDayRecords.length) examDayRecords.push(createExamDayRecord(dayLocalDateString(new Date())));
  }

  let examDayRecords = [];
  refreshDayRecords();
  renderExamDays();

  // 对外暴露：导入/删除等改变考试数据后立即重建分天视图
  window.refreshExamDays = () => {
    refreshDayRecords();
    renderExamDays();
    closeDrawer();
  };
  const openPlanBtn = document.getElementById('openPlanBtn');
  if (openPlanBtn) openPlanBtn.addEventListener('click', () => {
    refreshDayRecords();
    renderExamDays();
    closeDrawer();
  });
  if (scrim) scrim.addEventListener('click', closeDrawer);
  const drawerCloseBtn = document.getElementById('dayDrawerClose');
  if (drawerCloseBtn) drawerCloseBtn.addEventListener('click', closeDrawer);

  // 复用已有自定义科目对话框：仅记录“从分天编辑器打开的自定义”，不改主科目下拉原有逻辑
  const dayDialog = document.getElementById('customSubjectDialog');
  const dayCustomInput = document.getElementById('customSubjectInput');
  const dayConfirm = document.getElementById('customSubjectConfirm');
  const dayCancel = document.getElementById('customSubjectCancel');
  let dayPickerAwaitingCustom = false, dayActivePicker = null, dayPendingCustomName = '';

  if (dayConfirm) dayConfirm.addEventListener('click', () => {
    if (!dayPickerAwaitingCustom) return;
    dayPendingCustomName = (dayCustomInput.value || '').trim();
    if (dayPendingCustomName && dayActivePicker) {
      dayActivePicker.dataset.subject = dayPendingCustomName;
      dayActivePicker.textContent = '科目：' + dayPendingCustomName;
    }
    document.querySelectorAll('.subject-grid').forEach(grid => { grid.innerHTML = subjectGridHtml(); });
  });
  if (dayCancel) dayCancel.addEventListener('click', () => { dayPendingCustomName = ''; });
  if (dayDialog) dayDialog.addEventListener('closed', () => {
    if (dayPickerAwaitingCustom && dayActivePicker && dayPendingCustomName) {
      dayActivePicker.dataset.subject = dayPendingCustomName;
      dayActivePicker.textContent = '科目：' + dayPendingCustomName;
    }
    dayPickerAwaitingCustom = false;
    dayActivePicker = null;
    dayPendingCustomName = '';
    document.querySelectorAll('.subject-grid').forEach(grid => { grid.innerHTML = subjectGridHtml(); });
  });

  examDays.addEventListener('click', (e) => {
    const subjectCard = e.target.closest('.stack-subject-card');
    if (subjectCard) {
      const stack = subjectCard.closest('.exam-day-column');
      if (stack) openDrawer(stack.dataset.dayId, subjectCard.dataset.examId, false);
      return;
    }

    const viewBtn = e.target.closest('[data-view-day]');
    if (viewBtn) { openDrawer(viewBtn.dataset.viewDay, null, false); return; }

    const addExamDayButton = e.target.closest('.add-exam-day-column');
    if (addExamDayButton) {
      const dates = examDayRecords.map(day => day.date).sort();
      const latestDate = dates[dates.length - 1] || dayLocalDateString(new Date());
      const nextDate = new Date(latestDate + 'T12:00:00');
      nextDate.setDate(nextDate.getDate() + 1);
      examDayRecords.push(createExamDayRecord(dayLocalDateString(nextDate)));
      renderExamDays();
      return;
    }

    const deleteDayButton = e.target.closest('.day-delete');
    if (deleteDayButton) {
      const dayId = deleteDayButton.dataset.dayId;
      const day = examDayRecords.find(item => item.id === dayId);
      if (!day) return;
      const remaining = getExams().filter(exam => dayExamDateString(exam) !== day.date);
      saveExams(remaining);
      examDayRecords = examDayRecords.filter(item => item.id !== dayId);
      if (activeDayId === dayId) closeDrawer();
      renderExamDays();
      render();
      return;
    }

    const field = e.target.closest('.day-date-input');
    if (field) {
      const input = field.shadowRoot && field.shadowRoot.querySelector('input[type="date"]');
      if (input && input.showPicker) input.showPicker();
      return;
    }

    // 卡片首页的「添加科目」直接拉开侧边栏并展开编辑器
    const addButton = e.target.closest('.day-add-subject');
    if (addButton) {
      const stack = addButton.closest('.exam-day-column');
      if (stack) openDrawer(stack.dataset.dayId, null, true);
    }
  });

  if (drawer) drawer.addEventListener('click', (e) => {
    const picker = e.target.closest('.subject-picker');
    if (picker) { toggleSubjectPicker(picker); return; }

    const subjectButton = e.target.closest('.subject-grid-button');
    if (subjectButton) {
      const dropdown = subjectButton.closest('.subject-dropdown');
      const activePicker = dropdown.parentElement.querySelector('.subject-picker');
      activePicker.dataset.subject = subjectButton.dataset.subject;
      activePicker.textContent = '科目：' + subjectButton.dataset.subject;
      dropdown.classList.remove('open');
      return;
    }

    if (e.target.closest('.subject-grid-custom')) {
      const dropdown = e.target.closest('.subject-dropdown');
      dayActivePicker = dropdown.parentElement.querySelector('.subject-picker');
      dayPickerAwaitingCustom = true;
      dayPendingCustomName = '';
      dropdown.classList.remove('open');
      dayCustomInput.value = '';
      setTimeout(() => { dayDialog.open = true; }, 80);
      return;
    }

    if (e.target.closest('#drawerAddSubjectBtn')) { openDrawerEditor(); return; }
    if (e.target.closest('.day-cancel-subject')) { closeDrawerEditor(); return; }

    const deleteButton = e.target.closest('.day-subject-delete');
    if (deleteButton) {
      const id = deleteButton.dataset.id;
      if (!id) return;
      saveExams(getExams().filter(exam => String(exam.id) !== id));
      const day = examDayRecords.find(item => item.id === activeDayId);
      if (day) renderDaySubjectCards(day);
      render();
      return;
    }

    const confirmButton = e.target.closest('.day-confirm-subject');
    if (!confirmButton || !drawerEditor) return;
    const day = examDayRecords.find(item => item.id === activeDayId);
    if (!day) return;
    const name = drawerEditor.querySelector('.subject-picker').dataset.subject;
    const timeInputs = drawerEditor.querySelectorAll('.day-time-input');
    const startTime = timeInputs[0].value;
    const endTime = timeInputs[1].value;

    if (!day.date) { mdui.snackbar({ message: '请选择考试日期' }); return; }
    if (!name) { mdui.snackbar({ message: '请选择科目' }); return; }
    if (!startTime) { mdui.snackbar({ message: '请选择开始时间' }); return; }
    if (!endTime) { mdui.snackbar({ message: '请选择结束时间' }); return; }

    const start = day.date + 'T' + startTime;
    const end = day.date + 'T' + endTime;
    if (new Date(end).getTime() <= new Date(start).getTime()) {
      mdui.snackbar({ message: '结束时间必须晚于开始时间' });
      return;
    }

    const list = getExams();
    list.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, start, end });
    saveExams(list);
    highlightExamId = null;
    renderDaySubjectCards(day);
    closeDrawerEditor();
    render();
  });

  document.addEventListener('click', (e) => {
    if (e.target.closest('.day-subject-form')) return;
    document.querySelectorAll('.subject-dropdown').forEach(item => item.classList.remove('open'));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    document.querySelectorAll('.subject-dropdown').forEach(item => item.classList.remove('open'));
    if (drawer && drawer.classList.contains('open')) closeDrawer();
  });
  // 九宫格 fixed 浮层：滚动或缩放时跟随锚点重新定位
  const planContentEl = document.querySelector('.plan-page-content');
  if (planContentEl) planContentEl.addEventListener('scroll', repositionOpenDropdowns, { passive: true });
  document.querySelectorAll('.plan-column').forEach(col => {
    col.addEventListener('scroll', repositionOpenDropdowns, { passive: true });
  });
  examDays.addEventListener('scroll', repositionOpenDropdowns, { passive: true });
  if (drawer) drawer.addEventListener('scroll', repositionOpenDropdowns, { passive: true });
  window.addEventListener('resize', repositionOpenDropdowns);

  examDays.addEventListener('change', (e) => {
    if (!e.target.matches('.day-date-input')) return;
    const card = e.target.closest('.exam-day-column');
    const day = examDayRecords.find(item => item.id === card.dataset.dayId);
    const newDate = e.target.value;
    if (!newDate) { e.target.value = day.date; return; }
    if (examDayRecords.some(item => item !== day && item.date === newDate)) {
      e.target.value = day.date;
      mdui.snackbar({ message: '该日期已存在考试日' });
      return;
    }
    const previousDate = day.date;
    const exams = getExams();
    const updatedExams = exams.map(exam => {
      if (dayExamDateString(exam) !== previousDate) return exam;
      const start = new Date(exam.start);
      const end = new Date(exam.end);
      return {
        ...exam,
        start: newDate + 'T' + formatDayExamTime(start),
        end: newDate + 'T' + formatDayExamTime(end)
      };
    });
    if (updatedExams.some((exam, index) => exam !== exams[index])) saveExams(updatedExams);
    day.date = newDate;
    renderDaySubjectCards(day);
    render();
  });
})();

/* =========================================================
   横屏两栏独立滚动：只在内容高度确实超过可视高度时启用滚动条
   ========================================================= */
(function initPlanColumnScroll() {
  const inner = document.querySelector('.plan-inner');
  if (!inner) return;
  const columns = Array.from(inner.querySelectorAll('.plan-column'));
  if (!columns.length) return;
  const mq = window.matchMedia('(orientation: landscape) and (min-width: 900px)');

  function updatePlanColumnScroll() {
    const landscape = mq.matches;
    columns.forEach(col => {
      if (!landscape) {
        col.classList.remove('column-scrollable');
        col.removeAttribute('data-scroll');
        return;
      }
      const needs = col.scrollHeight > col.clientHeight + 1;
      // 状态未变时不改 class，避免滚动条出现/消失引起二次回流
      if (needs !== col.classList.contains('column-scrollable')) {
        col.classList.toggle('column-scrollable', needs);
      }
      col.setAttribute('data-scroll', needs ? 'yes' : 'no');
    });
  }

  let scheduled = false;
  function scheduleUpdate() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; updatePlanColumnScroll(); });
  }

  window.updatePlanColumnScroll = updatePlanColumnScroll;
  window.addEventListener('resize', scheduleUpdate);
  if (mq.addEventListener) mq.addEventListener('change', scheduleUpdate);
  else if (mq.addListener) mq.addListener(scheduleUpdate);

  const openBtn = document.getElementById('openPlanBtn');
  if (openBtn) openBtn.addEventListener('click', () => setTimeout(updatePlanColumnScroll, 80));

  // 卡片内容变化（导入、增删考试日等）后重新判断高度
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(() => scheduleUpdate());
    inner.querySelectorAll('.card').forEach(card => ro.observe(card));
  }
  setTimeout(updatePlanColumnScroll, 120);
})();

/* =========================================================
   Hash 路由：#main / #settings / #plan / #fullscreenclock / #countdown
   点击按钮同步写入 URL，浏览器后退由 popstate/hashchange 还原界面。
   ========================================================= */
(function initHashRouting() {
  const VIEWS = ['main', 'settings', 'plan', 'fullscreenclock', 'countdown'];
  const ALIASES = { setings: 'settings', clock: 'fullscreenclock', home: 'main', edit: 'plan' };
  let applying = false;

  function normalize(hash) {
    let h = String(hash || '').replace(/^#/, '').toLowerCase();
    h = ALIASES[h] || h;
    return VIEWS.indexOf(h) >= 0 ? h : 'main';
  }
  function writeHash(hash, replace) {
    const next = '#' + hash;
    if (location.hash === next) return;
    if (replace) history.replaceState(null, '', next);
    else history.pushState(null, '', next);
  }
  function closePlanWithMorph() {
    if (window.morphClose) window.morphClose();
    else if (isPlanOpen()) document.getElementById('planCloseBtn').click();
  }
  function apply(hash) {
    applying = true;
    try {
      if (hash === 'fullscreenclock' || hash === 'countdown') {
        closePlanWithMorph();
        setView('home');
        enterFocus(hash === 'fullscreenclock' ? 'clock' : 'countdown');
      } else if (hash === 'settings') {
        if (focusMode.active) exitFocus();
        closePlanWithMorph();
        setView('settings');
      } else if (hash === 'plan') {
        if (focusMode.active) exitFocus();
        setView('home');
        if (window.morphOpen) window.morphOpen();
        else if (!isPlanOpen()) document.getElementById('openPlanBtn').click();
      } else {
        if (focusMode.active) exitFocus();
        closePlanWithMorph();
        setView('home');
      }
    } finally {
      applying = false;
    }
  }
  /* popstate 与 hashchange 在同一次历史导航中会先后触发；若不去重，
     第二次 apply('plan') 会把刚启动的展开动画当作“打断”而取消。 */
  let lastHistoryHash = normalize(location.hash);
  function navigate(hash, replace) {
    if (applying) return;
    const view = normalize(hash);
    lastHistoryHash = view;
    writeHash(view, !!replace);
    apply(view);
  }
  window.chronpanelNavigate = navigate;
  window.chronpanelSyncHash = (hash) => {
    if (!applying) {
      const view = normalize(hash);
      lastHistoryHash = view;
      writeHash(view, false);
    }
  };
  function onHistoryChange() {
    const view = normalize(location.hash);
    if (view === lastHistoryHash) return;
    lastHistoryHash = view;
    apply(view);
  }
  window.addEventListener('popstate', onHistoryChange);
  window.addEventListener('hashchange', onHistoryChange);
  apply(lastHistoryHash);
})();
