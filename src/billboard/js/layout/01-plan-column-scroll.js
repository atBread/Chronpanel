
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
