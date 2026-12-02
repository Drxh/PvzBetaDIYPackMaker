// [DIY新增-弹窗会话数据模型] 仅管理本次页面会话内的弹窗草稿与校验。
// 本阶段刻意不接入工程 JSON、MessageBox 生成或运行时导出。
(() => {
  const MAX_CJK_EQUIVALENT_LENGTH = 6;
  const MAX_TEXT_UNITS = MAX_CJK_EQUIVALENT_LENGTH * 2;

  function clone(value) {
    return structuredClone(value);
  }

  function measureCjkEquivalentLength(value) {
    return Array.from(String(value ?? '')).reduce((total, character) => total + (character.codePointAt(0) <= 0x7f ? 1 : 2), 0);
  }

  // [DIY修复-弹窗长度剩余提示] 只显示剩余的中文字符等效长度；超限时归零并沿用字段错误样式。
  function formatRemainingLengthHint(value) {
    const remaining = Math.max(0, MAX_TEXT_UNITS - measureCjkEquivalentLength(value)) / 2;
    const formatted = Number.isInteger(remaining) ? String(remaining) : remaining.toFixed(1);
    return `还可输入 ${formatted} 个中文字符等效长度`;
  }

  function createButtonConfig(value = null) {
    return {
      label: String(value?.label ?? ''),
      actions: clone(Array.isArray(value?.actions) ? value.actions : []),
    };
  }

  function normalizePopup(value, fallbackId = '') {
    const mode = Number(value?.mode) === 1 ? 1 : 0;
    return {
      id: String(value?.id ?? fallbackId).trim(),
      name: String(value?.name ?? '').trim(),
      mode,
      title: String(value?.title ?? ''),
      text: String(value?.text ?? ''),
      single: createButtonConfig(value?.single),
      left: createButtonConfig(value?.left),
      right: createButtonConfig(value?.right),
    };
  }

  // [DIY新增-弹窗保存模式裁剪] 编辑时可临时切换查看另一模式；完整保存只留下当前模式，避免无效回调跟随弹窗退出编辑器。
  function keepCurrentModeOnly(value) {
    const popup = normalizePopup(value, value?.id);
    if (popup.mode === 0) {
      popup.left = createButtonConfig();
      popup.right = createButtonConfig();
    } else {
      popup.single = createButtonConfig();
    }
    return popup;
  }

  function validatePopupDraft(draft, { existingNames = [], excludeId = null } = {}) {
    const normalized = normalizePopup(draft, draft?.id);
    if (!normalized.name) return { valid: false, field: 'name', message: '请输入弹窗名称。' };
    const conflict = existingNames.some((entry) => entry.id !== excludeId && entry.name === normalized.name);
    if (conflict) return { valid: false, field: 'name', message: '弹窗名称已存在，请使用其他名称。' };
    if (measureCjkEquivalentLength(normalized.title) > MAX_TEXT_UNITS) {
      return { valid: false, field: 'title', message: '弹窗标题最多为 6 个中文字符等效长度。' };
    }
    const labels = normalized.mode === 0 ? [{ key: 'single', label: normalized.single.label }] : [
      { key: 'left', label: normalized.left.label },
      { key: 'right', label: normalized.right.label },
    ];
    const invalid = labels.find((entry) => measureCjkEquivalentLength(entry.label) > MAX_TEXT_UNITS);
    if (invalid) return { valid: false, field: `${invalid.key}Label`, message: '按钮文字最多为 6 个中文字符等效长度。' };
    return { valid: true, value: keepCurrentModeOnly(normalized) };
  }

  function normalizePopupSnapshot(snapshot) {
    const entries = Array.isArray(snapshot?.popups) ? snapshot.popups : [];
    const ids = new Set();
    const names = new Set();
    const popups = [];
    for (const entry of entries) {
      const popup = normalizePopup(entry);
      if (!popup.id || !popup.name || ids.has(popup.id) || names.has(popup.name)) return null;
      ids.add(popup.id);
      names.add(popup.name);
      popups.push(popup);
    }
    const nextId = Number(snapshot?.nextId);
    return {
      popups,
      nextId: Number.isInteger(nextId) && nextId > 0 ? nextId : popups.length + 1,
    };
  }

  // [DIY新增-弹窗纯数据仓库] 供 UI 控制器与静态测试共享新增、修改、删除语义；不涉及 DOM 或工程文件。
  function createPopupStore(initialSnapshot = { popups: [], nextId: 1 }) {
    let normalized = normalizePopupSnapshot(initialSnapshot);
    if (!normalized) normalized = { popups: [], nextId: 1 };
    let popups = normalized.popups;
    let nextId = normalized.nextId;

    function getSnapshot() {
      return { popups: clone(popups), nextId };
    }

    function save(draft, editingId = null) {
      const result = validatePopupDraft(draft, { existingNames: popups, excludeId: editingId });
      if (!result.valid) return result;
      const value = { ...result.value, id: editingId ?? `popup-${nextId++}` };
      if (editingId) {
        const index = popups.findIndex((popup) => popup.id === editingId);
        if (index < 0) return { valid: false, field: 'name', message: '要编辑的弹窗不存在。' };
        popups.splice(index, 1, value);
      } else {
        popups.push(value);
      }
      return { valid: true, value: clone(value), created: !editingId };
    }

    function remove(id) {
      const index = popups.findIndex((popup) => popup.id === String(id));
      if (index < 0) return null;
      return popups.splice(index, 1)[0];
    }

    function restore(snapshot) {
      const next = normalizePopupSnapshot(snapshot);
      if (!next) return false;
      popups = next.popups;
      nextId = next.nextId;
      return true;
    }

    return Object.freeze({ getSnapshot, save, remove, restore });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, {
    popupLibrary: Object.freeze({
      MAX_CJK_EQUIVALENT_LENGTH,
      MAX_TEXT_UNITS,
      createButtonConfig,
      measureCjkEquivalentLength,
      formatRemainingLengthHint,
      normalizePopup,
      keepCurrentModeOnly,
      normalizePopupSnapshot,
      validatePopupDraft,
      createPopupStore,
    }),
  });
})();
