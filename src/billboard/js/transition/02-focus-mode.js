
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
  document.getElementById('focusClockTime').textContent =
    pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  document.getElementById('focusClockDate').textContent =
    d.getFullYear() + '/' + pad(d.getMonth()+1) + '/' + pad(d.getDate())
    + ' ' + ['周日','周一','周二','周三','周四','周五','周六'][d.getDay()];

  const exam = getActiveExam(now);
  const cdLabel = document.getElementById('focusCdLabel');
  const cdName = document.getElementById('focusCdName');
  const cdA = document.getElementById('focusCdA');
  const cdB = document.getElementById('focusCdB');
  const cdC = document.getElementById('focusCdC');
  const cdD = document.getElementById('focusCdD');
  const cdStatus = document.getElementById('focusStatus');

  if (!exam) {
    cdLabel.textContent = '倒计时';
    cdName.textContent = '暂无考试安排';
    cdName.className = 'focus-cd-name waiting';
    cdA.textContent = '0'; cdB.textContent = '00';
    cdC.textContent = '00'; cdD.textContent = '00';
    cdStatus.textContent = '请添加考试';
    cdStatus.className = 'focus-status';
    [cdA, cdB, cdC, cdD].forEach(e => e.className = 'focus-cd-num');
    setExamProgress('focusProgress', 'focusProgressText', null, now);
  } else {
    const phase = getPhase(exam.startMs, exam.endMs, now);
    cdName.textContent = exam.name;
    cdName.className = 'focus-cd-name ' + phase;

    if (phase === 'waiting') {
      cdLabel.textContent = '距离考试开始';
      const p = diffParts(exam.startMs - now);
      cdA.textContent = p.days; cdB.textContent = pad(p.hrs);
      cdC.textContent = pad(p.mins); cdD.textContent = pad(p.secs);
      const urgent = p.days === 0 && p.hrs === 0 && p.mins < 30;
      [cdA, cdB, cdC, cdD].forEach(e => { e.className = 'focus-cd-num' + (urgent ? ' urgent' : ''); });
      cdStatus.textContent = '倒计时中';
      cdStatus.className = 'focus-status waiting';
    } else if (phase === 'running') {
      cdLabel.textContent = '距离考试结束';
      const p = diffParts(exam.endMs - now);
      cdA.textContent = p.days; cdB.textContent = pad(p.hrs);
      cdC.textContent = pad(p.mins); cdD.textContent = pad(p.secs);
      const urgent = p.days === 0 && p.hrs === 0 && p.mins < 30;
      [cdA, cdB, cdC, cdD].forEach(e => { e.className = 'focus-cd-num running' + (urgent ? ' urgent' : ''); });
      cdStatus.textContent = '考试进行中，剩余时间';
      cdStatus.className = 'focus-status running';
    } else {
      cdLabel.textContent = '考试已结束';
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
    pipLabel.textContent = '倒计时';
    pipName.textContent = '暂无考试安排';
    pipName.className = 'focus-pip-name waiting';
    pipCd.textContent = '--:--:--';
    pipCd.className = 'focus-pip-cd';
    pipStatus.textContent = '';
  } else {
    const phase = getPhase(exam.startMs, exam.endMs, now);
    pipLabel.textContent = '倒计时';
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

/* 焦点大界面：按配置渲染小部件 */
function updateFocusWidgets(now) {
  const cfg = getWidgetConfig();
  const { current, next } = getWidgetContext(now);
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

  if (cfg.subject) elSub.textContent = current ? current.name : '暂无考试安排';
  if (cfg.range) {
    elRange.textContent = current
      ? fmtDT(current.start) + ' — ' + fmtDT(current.end)
      : '暂无考试时间段';
  }
  if (cfg.next) {
    elNext.innerHTML = next
      ? '下一科目：<b>' + escapeHtml(next.name) + '</b>（' + fmtDT(next.start) + '）'
      : '暂无下一科目';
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

document.getElementById('nowTime').addEventListener('click', () => enterFocus('clock'));
document.getElementById('analogClock').addEventListener('click', () => enterFocus('clock'));
document.getElementById('standardClock').addEventListener('click', () => enterFocus('clock'));
document.getElementById('cdRow').addEventListener('click', () => enterFocus('countdown'));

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

focusCloseBtn.addEventListener('click', exitFocus);

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && focusMode.active) exitFocus();
});
