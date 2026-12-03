// 提示词窗口独立于工程状态；复制失败保留选区，不虚报成功。
(() => {
  async function copyProjectAiPrompt({ navigator, document, textarea }) {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(textarea.value);
        return true;
      }
    } catch { /* file:// 或权限限制时，继续尝试选区复制。 */ }
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    try { return document.execCommand?.('copy') === true; }
    catch { return false; }
  }

  // 原生 dialog 管理 Escape 与焦点；不会保存、重置或修改当前工程。
  function createProjectAiPromptController({ document, navigator, prompt }) {
    const dialog = document.getElementById('projectAiPromptDialog');
    const textarea = document.getElementById('projectAiPromptText');
    const status = document.getElementById('projectAiPromptStatus');
    const copy = document.getElementById('copyProjectAiPrompt');
    textarea.value = prompt;
    function open() {
      status.textContent = '复制后附上需求即可新建；修改时再附上原工程 JSON。';
      if (!dialog.open) dialog.showModal();
    }
    ['openProjectAiPrompt', 'projectHomeAiPrompt'].forEach((id) => document.getElementById(id)?.addEventListener('click', open));
    document.getElementById('closeProjectAiPrompt').addEventListener('click', () => dialog.close());
    copy.addEventListener('click', async () => {
      copy.disabled = true;
      try {
        const copied = await copyProjectAiPrompt({ navigator, document, textarea });
        status.textContent = copied ? '已复制到剪贴板。' : '自动复制失败，已选中全文，请按 Ctrl+C 复制。';
      } finally { copy.disabled = false; }
    });
    return Object.freeze({ open });
  }
  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { copyProjectAiPrompt, createProjectAiPromptController });
  if (window.document?.getElementById('projectAiPromptDialog')) {
    createProjectAiPromptController({ document: window.document, navigator: window.navigator, prompt: window.PvzBetaDIYMaker.PROJECT_AI_PROMPT });
  }
})();
