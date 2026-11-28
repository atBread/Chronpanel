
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
  renderMain(exams, now);
  renderList(exams, now);
  if (typeof updateWidgetPreview === 'function') updateWidgetPreview(now);
  if (focusMode.active) renderFocus(now);
}
