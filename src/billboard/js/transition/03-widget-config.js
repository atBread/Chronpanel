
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
  const d = new Date(now || Date.now());
  const parts = [];

  if (cfg.clock) {
    parts.push('<div class="wp-item wp-clock">' +
      pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) + '</div>');
  }
  if (cfg.subject) {
    parts.push('<div class="wp-item wp-subject">' +
      escapeHtml(current ? current.name : '暂无考试安排') + '</div>');
  }
  if (cfg.range) {
    parts.push('<div class="wp-item wp-range">' +
      (current ? fmtDT(current.start) + ' — ' + fmtDT(current.end) : '暂无考试时间段') + '</div>');
  }
  if (cfg.next) {
    parts.push('<div class="wp-item wp-next">' +
      (next ? '下一科目：<b>' + escapeHtml(next.name) + '</b>（' + fmtDT(next.start) + '）' : '暂无下一科目') +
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
