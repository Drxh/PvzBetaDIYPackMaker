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

    function save(scope, { id = null, name, type, value } = {}) {
      if (!hasScope(scope)) return { entry: null, error: 'unknown-scope' };
      const normalizedName = String(name ?? '').trim();
      if (!normalizedName) return { entry: null, error: 'empty-name' };
      if (RESERVED_SEARCH_NAME_PATTERN.test(normalizedName)) return { entry: null, error: 'reserved-search-character' };
      const normalizedType = String(type ?? typesForScope(scope)[0]);
      if (!typesForScope(scope).includes(normalizedType)) return { entry: null, error: 'unsupported-type' };
      const fixedRuntimeValue = (scope === 'Save' || scope === 'Config') && ['int', 'bool', 'float'].includes(normalizedType);
      const normalizedValue = fixedRuntimeValue ? normalizeFixedRuntimeValue(normalizedType, value) : String(value ?? '');
      if (normalizedValue === null) return { entry: null, error: 'invalid-value' };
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
      });
      if (index >= 0) entries[index] = entry;
      else entries.push(entry);
      return { entry: { ...entry }, error: null };
    }

    function saveBatch(scope, { name, type, value, count } = {}) {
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

    return Object.freeze({ scopes: VARIABLE_SCOPES, typesForScope, list, get, save, saveBatch, remove, getSnapshot, restoreSnapshot });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createVariableLibrary });
})();
