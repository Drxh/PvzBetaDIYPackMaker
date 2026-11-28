(() => {
  // 字体控件保存文字与样式，不保存渲染后的贴图；实际字体资源打包将在后续阶段处理。
  function createFontComponentLibrary() {
    const components = [];
    let nextId = 1;

    function normalizeStyle(style = {}) {
      return Object.freeze({
        family: String(style.family || 'Microsoft YaHei'),
        fontResourceId: style.fontResourceId ? String(style.fontResourceId) : null,
        size: Math.max(1, Math.round(Number(style.size) || 36)),
        weight: String(style.weight || '700'),
        italic: Boolean(style.italic),
        align: ['left', 'center', 'right'].includes(style.align) ? style.align : 'center',
        verticalAlign: ['start', 'center', 'end'].includes(style.verticalAlign) ? style.verticalAlign : 'center',
        color: String(style.color || '#ffffff'),
        strokeEnabled: Boolean(style.strokeEnabled),
        strokeColor: String(style.strokeColor || '#111827'),
        strokeWidth: Math.max(0, Math.round(Number(style.strokeWidth) || 0)),
        shadowEnabled: Boolean(style.shadowEnabled),
        shadowColor: String(style.shadowColor || '#000000'),
        shadowX: Number(style.shadowX) || 0,
        shadowY: Number(style.shadowY) || 0,
        shadowBlur: Math.max(0, Number(style.shadowBlur) || 0),
      });
    }

    function createComponent({ name, text, style } = {}, previous = null) {
      const id = previous?.id ?? `font:${nextId++}`;
      return Object.freeze({
        id,
        name: String(name || '').trim() || previous?.name || `字体控件 ${nextId - 1}`,
        type: '字体控件',
        text: String(text || '示例文字'),
        style: normalizeStyle(style),
        createdAt: previous?.createdAt ?? Date.now(),
        updatedAt: Date.now(),
      });
    }

    function add(definition = {}) {
      const component = createComponent(definition);
      components.push(component);
      return component;
    }

    function list() { return [...components]; }
    function get(componentId) { return components.find((component) => component.id === componentId) ?? null; }
    function update(componentId, definition = {}) {
      const index = components.findIndex((component) => component.id === componentId);
      if (index === -1) return null;
      const component = createComponent(definition, components[index]);
      components[index] = component;
      return component;
    }
    function remove(componentId) {
      const index = components.findIndex((component) => component.id === componentId);
      return index === -1 ? null : components.splice(index, 1)[0];
    }

    // [DIY新增-工程历史文字控件快照] 记录已确认的文字控件内容和样式。
    function getSnapshot() { return { components: structuredClone(components), nextId }; }

    // [DIY新增-工程历史文字控件恢复] 恢复文字控件资源配置，不更改运行时 JSON。
    function restoreSnapshot(snapshot) {
      if (!snapshot || !Array.isArray(snapshot.components)) return false;
      components.splice(0, components.length, ...snapshot.components.map((entry) => Object.freeze({ ...entry, style: Object.freeze({ ...(entry.style || {}) }) })));
      nextId = Math.max(1, Number(snapshot.nextId) || 1);
      return true;
    }

    return Object.freeze({ add, list, get, update, remove, getSnapshot, restoreSnapshot });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createFontComponentLibrary });
})();
