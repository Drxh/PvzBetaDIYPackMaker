(() => {
function createSceneState(seedScene) {
  const nodes = seedScene.nodes.map((node) => ({ ...node }));

  function normalizeName(name, fallback = '节点') {
    return String(name ?? '').trim() || fallback;
  }

  function hasReservedSearchCharacter(name) {
    return /"/.test(String(name ?? ''));
  }

  function normalizeCoordinate(value) {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : 0;
  }

  function hasName(name, excludeId = null) {
    return nodes.some((node) => node.id !== excludeId && node.name === name);
  }

  function createCopyName(name) {
    // 连续复制“名称_副本01”时沿用原始名称，得到“名称_副本02”，不嵌套副本后缀。
    const normalized = normalizeName(name);
    const base = normalized.replace(/_副本\d+$/, '') || normalized;
    let index = 1;
    let candidate = `${base}_副本${String(index).padStart(2, '0')}`;
    while (hasName(candidate)) {
      index += 1;
      candidate = `${base}_副本${String(index).padStart(2, '0')}`;
    }
    return candidate;
  }

  function createUniqueName(name, fallback) {
    const normalized = normalizeName(name, fallback);
    return hasName(normalized) ? createCopyName(normalized) : normalized;
  }

  function getNode(nodeId) {
    return nodes.find((node) => node.id === nodeId) ?? nodes[0] ?? null;
  }

  function addImageNode({ name, ddImage, x, y, width, height }) {
    const index = nodes.filter((node) => node.type === '图片').length + 1;
    const imageWidth = Math.max(1, Math.round(width));
    const imageHeight = Math.max(1, Math.round(height));
    const node = {
      id: `Image${String(index).padStart(2, '0')}`,
      name: createUniqueName(name, '贴图'),
      type: '图片',
      visibleCondition: 'true',
      // 坐标允许超出 800×600；预览画布负责裁剪画面外的部分。
      x: normalizeCoordinate(x),
      y: normalizeCoordinate(y),
      width: imageWidth,
      height: imageHeight,
      // 贴图保留原始尺寸，属性栏中的宽高通过这两个缩放系数计算显示尺寸。
      scaleX: 1,
      scaleY: 1,
      aspectRatioLocked: true,
      ddImage,
      // 锁定节点仍会参与渲染与图层排序，但不接收画布选择和拖拽。
      locked: false,
      hoverDDImage: null,
      action: 'null',
    };
    nodes.push(node);
    return node;
  }

  // 按钮节点保存控件快照，使拖入画布后的节点与左侧控件模板相互独立。
  function addButtonNode({ name, componentId, componentSnapshot, x, y, width, height }) {
    const node = {
      id: createNodeId('Button'),
      name: createUniqueName(name, '按钮控件'),
      type: '按钮',
      visibleCondition: 'true',
      x: normalizeCoordinate(x),
      y: normalizeCoordinate(y),
      width: Math.max(1, Math.round(width)),
      height: Math.max(1, Math.round(height)),
      componentId: String(componentId || ''),
      // 画布节点持有自己的配置副本，后续编辑该节点不会修改左侧控件模板或其他节点。
      buttonComponent: componentSnapshot ? structuredClone(componentSnapshot) : null,
      // 禁用条件与可见条件同样采用原始 Intro 条件表达式；默认按钮可用。
      disabledCondition: 'false',
      // 兼容旧会话的布尔禁用状态；新属性面板只写入 disabledCondition。
      disabled: false,
      locked: false,
      action: 'null',
    };
    nodes.push(node);
    return node;
  }

  // 字体节点只引用字体控件 ID；实际字形与样式由控件资源统一维护。
  function addFontNode({ name, componentId, componentSnapshot, x, y, width, height }) {
    const node = {
      id: createNodeId('Font'),
      name: createUniqueName(name, '字体控件'),
      type: '文字',
      visibleCondition: 'true',
      x: normalizeCoordinate(x),
      y: normalizeCoordinate(y),
      width: Math.max(1, Math.round(width)),
      height: Math.max(1, Math.round(height)),
      fontComponentId: String(componentId || ''),
      // 字体节点同样独立保存样式，避免多个已拖入文字控件相互联动。
      fontComponent: componentSnapshot ? structuredClone(componentSnapshot) : null,
      locked: false,
      action: 'null',
    };
    nodes.push(node);
    return node;
  }

  function createNodeId(type) {
    const prefix = type === '图片' ? 'Image' : String(type || 'Node');
    let nextIndex = 1;
    let id = `${prefix}${String(nextIndex).padStart(2, '0')}`;
    while (nodes.some((node) => node.id === id)) {
      nextIndex += 1;
      id = `${prefix}${String(nextIndex).padStart(2, '0')}`;
    }
    return id;
  }

  function pasteNode(snapshot, { offsetX = 10, offsetY = 10 } = {}) {
    if (!snapshot) return null;
    const node = {
      ...snapshot,
      id: createNodeId(snapshot.type),
      name: createCopyName(snapshot.name),
      x: normalizeCoordinate(snapshot.x) + normalizeCoordinate(offsetX),
      y: normalizeCoordinate(snapshot.y) + normalizeCoordinate(offsetY),
    };
    nodes.push(node);
    return node;
  }

  function renameNode(nodeId, name) {
    const node = nodes.find((entry) => entry.id === nodeId);
    if (!node) return { node: null, error: 'unknown-node' };
    const normalized = normalizeName(name, node.name);
    if (hasReservedSearchCharacter(normalized)) return { node: null, error: 'reserved-search-character' };
    if (hasName(normalized, node.id)) return { node: null, error: 'duplicate-name' };
    node.name = normalized;
    return { node, error: null };
  }

  // [DIY新增-场景图层排序] nodes 数组按实际绘制顺序保存：首项最底层，末项最顶层。
  function moveLayerToIndex(nodeId, targetIndex) {
    const sourceIndex = nodes.findIndex((node) => node.id === nodeId);
    const numericTarget = Number(targetIndex);
    if (sourceIndex === -1 || !Number.isFinite(numericTarget)) return null;
    const safeTarget = Math.max(0, Math.min(nodes.length - 1, Math.trunc(numericTarget)));
    if (safeTarget === sourceIndex) return nodes[sourceIndex];
    const [node] = nodes.splice(sourceIndex, 1);
    nodes.splice(safeTarget, 0, node);
    return node;
  }

  // [DIY新增-场景图层排序] 保留原有 + / - 单层移动语义，正数向最前层、负数向最底层。
  function moveLayer(nodeId, delta) {
    const sourceIndex = nodes.findIndex((node) => node.id === nodeId);
    if (sourceIndex === -1 || !Number.isFinite(Number(delta))) return null;
    return moveLayerToIndex(nodeId, sourceIndex + Math.sign(Number(delta)));
  }

  // [DIY新增-场景图层排序] 将指定节点直接移动到最高 z-index，不改变节点其他属性。
  function moveLayerToTop(nodeId) {
    return moveLayerToIndex(nodeId, nodes.length - 1);
  }

  // [DIY新增-场景图层排序] 将指定节点直接移动到最低 z-index，不改变节点其他属性。
  function moveLayerToBottom(nodeId) {
    return moveLayerToIndex(nodeId, 0);
  }

  function getLayerIndex(nodeId) {
    return nodes.findIndex((node) => node.id === nodeId);
  }

  function removeNode(nodeId) {
    const index = nodes.findIndex((node) => node.id === nodeId);
    if (index === -1) return null;
    return nodes.splice(index, 1)[0];
  }

  return Object.freeze({ nodes, getNode, getLayerIndex, addImageNode, addButtonNode, addFontNode, pasteNode, renameNode, moveLayer, moveLayerToTop, moveLayerToBottom, removeNode });
}

window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createSceneState });
})();
