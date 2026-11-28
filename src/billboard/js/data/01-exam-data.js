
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
