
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
