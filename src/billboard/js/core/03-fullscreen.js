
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
