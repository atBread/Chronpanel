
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
    if (isPlanOpen()) document.getElementById('planCloseBtn').click();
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
if (navHomeBtn) navHomeBtn.addEventListener('click', () => setView('home'));
if (navSettingsBtn) navSettingsBtn.addEventListener('click', () => setView('settings'));
/* 右下角 FAB：播放全域时间界面 */
if (playFab) playFab.addEventListener('click', () => enterFocus('clock'));

/* 主页"管理考试计划"按钮打开计划页时，回到首页视图 */
const planOpenSync = document.getElementById('openPlanBtn');
if (planOpenSync) planOpenSync.addEventListener('click', () => {
  if (isSettingsOpen()) setView('home');
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && isSettingsOpen()) setView('home');
});

/* 初始化高亮态 */
setView('home');

focusOverlay.addEventListener('click', (e) => {
  if (e.target === focusOverlay) exitFocus();
});
