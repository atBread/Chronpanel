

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
