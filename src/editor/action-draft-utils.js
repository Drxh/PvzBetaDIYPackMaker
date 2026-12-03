// [DIY新增-动作草稿共用工具] 按钮与后续弹窗回调共用动作默认值、可用性与变量值规范化；
// 不包含 DOM、工程历史或运行时导出，避免把不同宿主的保存事务耦合在一起。
(() => {
  function cloneActions(value) {
    return structuredClone(Array.isArray(value) ? value : []).map((action) => {
      const normalized = { ...(action || {}) };
      // [DIY弹窗动作迁移] 早期 UI 曾将此动作命名为“弹出信息”；统一为“弹出弹窗”，
      // 旧草稿仍可在选择器中补齐目标弹窗，避免打开旧按钮后留下过时文案。
      if (normalized.type === '弹出信息') normalized.type = '弹出弹窗';
      if (normalized.type === '弹出弹窗') {
        normalized.popupId = typeof normalized.popupId === 'string' && normalized.popupId ? normalized.popupId : null;
      }
      return normalized;
    });
  }

  function defaultVariableValue(entry) {
    if (!entry) return '';
    if (entry.type === 'bool') return 'false';
    if (entry.type === 'int' || entry.type === 'float') return '0';
    return '';
  }

  function normalizeVariableValue(entry, value) {
    const text = String(value ?? '').trim();
    if (!entry) return '';
    if (entry.type === 'bool') return text === 'true' ? 'true' : 'false';
    if (entry.type === 'int') {
      const numeric = Number(text);
      if (!Number.isFinite(numeric)) return '0';
      return String(Math.max(-2147483648, Math.min(2147483647, Math.trunc(numeric))));
    }
    if (entry.type === 'float') {
      const numeric = Number(text);
      if (!Number.isFinite(numeric)) return '0';
      return String(Math.max(-3.402823466e38, Math.min(3.402823466e38, numeric)));
    }
    return String(value ?? '');
  }

  function createAction(type, { defaultSceneId = null } = {}) {
    const id = `action:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`;
    if (type === '设置场景' || type === '设置默认场景') return { id, type, sceneId: defaultSceneId };
    if (type === '设置变量') return { id, type, variable: null, value: '' };
    if (type === '进入关卡') return { id, type, levelId: null };
    if (type === '弹出弹窗') return { id, type, popupId: null };
    return { id, type: String(type ?? '') };
  }

  function isActionTypeAvailable(actions, actionType) {
    const actionTypes = (Array.isArray(actions) ? actions : []).map((action) => action?.type);
    // [DIY弹窗动作互斥] 弹窗停留在当前 Scene，不能与场景跳转或进入关卡放进同一动作链。
    // “设置变量”不在此限制内，允许先改变量再弹窗或从弹窗回调改变量。
    const hasPopup = actionTypes.includes('弹出弹窗');
    const hasSceneOrLevel = actionTypes.includes('设置场景')
      || actionTypes.includes('设置默认场景')
      || actionTypes.includes('进入关卡');
    if (actionType === '弹出弹窗') return !hasSceneOrLevel;
    if (actionType === '设置默认场景') return !hasPopup && !actionTypes.includes(actionType);
    if (actionType === '设置场景' || actionType === '进入关卡') {
      return !hasPopup && !actionTypes.includes('设置场景') && !actionTypes.includes('进入关卡');
    }
    return true;
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, {
    actionDraftUtils: Object.freeze({ cloneActions, defaultVariableValue, normalizeVariableValue, createAction, isActionTypeAvailable }),
  });
})();
