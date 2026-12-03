(() => {
  // 变量页只维护既有 JSON 顶层分区的编辑会话数据；不定义导出格式或运行时语义。
  const VARIABLE_SCOPES = Object.freeze(['Save', 'Data', 'Config']);
  // Save / Data 只接受运行时数值类型；Config 额外沿用原有编辑器的文本与常量类型。
  const VARIABLE_TYPES_BY_SCOPE = Object.freeze({
    Save: Object.freeze(['int', 'bool', 'float']),
    Data: Object.freeze(['int', 'bool', 'float']),
    Config: Object.freeze(['int', 'bool', 'float', 'string', 'const']),
  });
  const INTEGER_PATTERN = /^-?(?:0|[1-9]\d*)$/;
  const NUMBER_PATTERN = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/;
  const MIN_INT32 = -2147483648;
  const MAX_INT32 = 2147483647;
  const MAX_FLOAT32 = 3.402823466e38;
  const MAX_BATCH_CREATE_COUNT = 1000;
  const RESERVED_SEARCH_NAME_PATTERN = /"/;
  const RGBA_PATTERN = /^0x([0-9a-f]{6})([0-9a-f]{2})?$/iu;

  function normalizeFixedRuntimeValue(type, value) {
    const text = String(value ?? '').trim();
    if (type === 'bool') return text === 'true' || text === 'false' ? text : null;
    if (type === 'int') {
      const numeric = Number(text);
      return INTEGER_PATTERN.test(text) && numeric >= MIN_INT32 && numeric <= MAX_INT32 ? text : null;
    }
    if (type === 'float') {
      const numeric = Number(text);
      return NUMBER_PATTERN.test(text) && Number.isFinite(numeric) && Math.abs(numeric) <= MAX_FLOAT32 ? text : null;
    }
    return null;
  }

  // [DIY配置颜色] ExtraDIYList 只接受 0xRRGGBBAA；制作器色板只编辑 RGB，统一补不透明 alpha。
  function normalizeConfigRgba(value) {
    const match = RGBA_PATTERN.exec(String(value ?? '').trim());
    return match ? `0x${match[1].toUpperCase()}${(match[2] || 'FF').toUpperCase()}` : null;
  }

  function createVariableLibrary() {
    const entriesByScope = new Map(VARIABLE_SCOPES.map((scope) => [scope, []]));
    let nextId = 1;

    function hasScope(scope) {
      return VARIABLE_SCOPES.includes(scope);
    }

    function typesForScope(scope) {
      return hasScope(scope) ? VARIABLE_TYPES_BY_SCOPE[scope] : [];
    }

    function list(scope) {
      return hasScope(scope) ? entriesByScope.get(scope).map((entry) => ({ ...entry })) : [];
    }

    function get(scope, id) {
      return list(scope).find((entry) => entry.id === id) ?? null;
    }

    function remove(scope, id) {
      if (!hasScope(scope)) return false;
      const entries = entriesByScope.get(scope);
      const index = entries.findIndex((entry) => entry.id === id);
      if (index < 0) return false;
      entries.splice(index, 1);
      return true;
    }

    // [DIY配置注册顺序] Config 的成员顺序就是 ExtraDIYList 配置页的显示顺序；
    // 只开放 Config 重排，避免误把 Save / Data 的运行期注册顺序变成可编辑语义。
    function move(scope, id, delta) {
      if (scope !== 'Config') return false;
      const entries = entriesByScope.get(scope);
      const index = entries.findIndex((entry) => entry.id === id);
      const target = index + Number(delta);
      if (index < 0 || !Number.isInteger(target) || target < 0 || target >= entries.length) return false;
      [entries[index], entries[target]] = [entries[target], entries[index]];
      return true;
    }

    // [DIY配置拖拽排序] 拖放只重排 Config，保存顺序即 ExtraDIYList 的配置显示顺序。
    function moveTo(scope, id, targetIndex) {
      if (scope !== 'Config') return false;
      const entries = entriesByScope.get(scope);
      const index = entries.findIndex((entry) => entry.id === id);
      const destination = Number(targetIndex);
      if (index < 0 || !Number.isInteger(destination) || destination < 0 || destination >= entries.length || index === destination) return false;
      const [entry] = entries.splice(index, 1);
      entries.splice(destination, 0, entry);
      return true;
    }

    function save(scope, { id = null, name, type, value, textColor = null, buttonColor = null } = {}) {
      if (!hasScope(scope)) return { entry: null, error: 'unknown-scope' };
      const normalizedName = String(name ?? '').trim();
      if (!normalizedName) return { entry: null, error: 'empty-name' };
      if (RESERVED_SEARCH_NAME_PATTERN.test(normalizedName)) return { entry: null, error: 'reserved-search-character' };
      const normalizedType = String(type ?? typesForScope(scope)[0]);
      if (!typesForScope(scope).includes(normalizedType)) return { entry: null, error: 'unsupported-type' };
      const fixedRuntimeValue = (scope === 'Save' || scope === 'Config') && ['int', 'bool', 'float'].includes(normalizedType);
      const normalizedValue = fixedRuntimeValue ? normalizeFixedRuntimeValue(normalizedType, value) : String(value ?? '');
      if (normalizedValue === null) return { entry: null, error: 'invalid-value' };
      const normalizedTextColor = scope === 'Config' && textColor != null ? normalizeConfigRgba(textColor) : null;
      const normalizedButtonColor = scope === 'Config' && buttonColor != null ? normalizeConfigRgba(buttonColor) : null;
      if ((textColor != null && !normalizedTextColor) || (buttonColor != null && !normalizedButtonColor)) return { entry: null, error: 'invalid-color' };
      const entries = entriesByScope.get(scope);
      if (entries.some((entry) => entry.name === normalizedName && entry.id !== id)) {
        return { entry: null, error: 'duplicate-name' };
      }
      const index = id ? entries.findIndex((entry) => entry.id === id) : -1;
      const entry = Object.freeze({
        id: index >= 0 ? entries[index].id : `variable:${nextId++}`,
        name: normalizedName,
        type: normalizedType,
        // Save 与 Config 的运行时数值类型仅接受固定值；其余分区暂按文本保留，尚不导出。
        value: normalizedValue,
        ...(scope === 'Config' && normalizedTextColor ? { textColor: normalizedTextColor } : {}),
        ...(scope === 'Config' && normalizedButtonColor ? { buttonColor: normalizedButtonColor } : {}),
      });
      if (index >= 0) entries[index] = entry;
      else entries.push(entry);
      return { entry: { ...entry }, error: null };
    }

    function saveBatch(scope, { name, type, value, count, textColor = null, buttonColor = null } = {}) {
      if (!hasScope(scope)) return { entries: [], error: 'unknown-scope' };
      const normalizedName = String(name ?? '').trim();
      if (!normalizedName) return { entries: [], error: 'empty-name' };
      if (RESERVED_SEARCH_NAME_PATTERN.test(normalizedName)) return { entries: [], error: 'reserved-search-character' };
      const normalizedCount = Number(count);
      if (!Number.isInteger(normalizedCount) || normalizedCount < 1 || normalizedCount > MAX_BATCH_CREATE_COUNT) {
        return { entries: [], error: 'invalid-count' };
      }
      const normalizedType = String(type ?? typesForScope(scope)[0]);
      if (!typesForScope(scope).includes(normalizedType)) return { entries: [], error: 'unsupported-type' };
      const fixedRuntimeValue = (scope === 'Save' || scope === 'Config') && ['int', 'bool', 'float'].includes(normalizedType);
      const normalizedValue = fixedRuntimeValue ? normalizeFixedRuntimeValue(normalizedType, value) : String(value ?? '');
      if (normalizedValue === null) return { entries: [], error: 'invalid-value' };
      const normalizedTextColor = scope === 'Config' && textColor != null ? normalizeConfigRgba(textColor) : null;
      const normalizedButtonColor = scope === 'Config' && buttonColor != null ? normalizeConfigRgba(buttonColor) : null;
      if ((textColor != null && !normalizedTextColor) || (buttonColor != null && !normalizedButtonColor)) return { entries: [], error: 'invalid-color' };
      const template = normalizedName.includes('%d') ? normalizedName : `${normalizedName}_%d`;
      const names = Array.from({ length: normalizedCount }, (_, index) => template.replace(/%d/g, String(index + 1)));
      const uniqueNames = new Set(names);
      const entries = entriesByScope.get(scope);
      if (uniqueNames.size !== names.length || names.some((entryName) => entries.some((entry) => entry.name === entryName))) {
        return { entries: [], error: 'duplicate-name' };
      }
      const created = names.map((entryName) => Object.freeze({
        id: `variable:${nextId++}`,
        name: entryName,
        type: normalizedType,
        value: normalizedValue,
        ...(scope === 'Config' && normalizedTextColor ? { textColor: normalizedTextColor } : {}),
        ...(scope === 'Config' && normalizedButtonColor ? { buttonColor: normalizedButtonColor } : {}),
      }));
      entries.push(...created);
      return { entries: created.map((entry) => ({ ...entry })), error: null };
    }

    // [DIY新增-工程历史变量快照] 仅复制现有 Save / Data / Config 会话变量，不定义任何导出格式。
    function getSnapshot() {
      return { scopes: Object.fromEntries(VARIABLE_SCOPES.map((scope) => [scope, list(scope)])), nextId };
    }

    // [DIY新增-工程历史变量恢复] 原地恢复变量分区与自增 ID，供工程历史撤回/重做使用。
    function restoreSnapshot(snapshot) {
      if (!snapshot?.scopes) return false;
      VARIABLE_SCOPES.forEach((scope) => {
        const entries = Array.isArray(snapshot.scopes[scope]) ? snapshot.scopes[scope] : [];
        entriesByScope.set(scope, entries.map((entry) => Object.freeze({ ...entry })));
      });
      nextId = Math.max(1, Number(snapshot.nextId) || 1);
      return true;
    }

    return Object.freeze({ scopes: VARIABLE_SCOPES, typesForScope, list, get, save, saveBatch, remove, move, moveTo, getSnapshot, restoreSnapshot });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createVariableLibrary });
})();
