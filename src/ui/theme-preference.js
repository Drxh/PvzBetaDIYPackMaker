// [UI视觉改造-主题持久化] 复用原 body.light；不访问工程模型，不接管现有按钮事件。
(() => {
  // [UI视觉改造-独立设置] 存储受限时仍允许原主题切换正常运行。
  const storageKey = 'diypackmaker.ui.theme';
  try {
    const preference = localStorage.getItem(storageKey);
    if (preference === 'light' || preference === 'dark') {
      document.body.classList.toggle('light', preference === 'light');
    }
  } catch { /* [UI视觉改造-存储降级] 禁用存储不影响编辑器和当前主题。 */ }
  // [UI视觉改造-状态观察] 仅主题变化时写入设置；其他 body class 变化不写入。
  let previous = document.body.classList.contains('light');
  new MutationObserver(() => {
    const light = document.body.classList.contains('light');
    if (previous === light) return;
    previous = light;
    try {
      localStorage.setItem(storageKey, light ? 'light' : 'dark');
    } catch { /* [UI视觉改造-存储降级] 保持本次会话主题可用。 */ }
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();
