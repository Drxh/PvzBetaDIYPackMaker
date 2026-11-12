(() => {
function createSceneState(seedScene) {
  const nodes = seedScene.nodes.map((node) => ({ ...node }));

  function getNode(nodeId) {
    return nodes.find((node) => node.id === nodeId) ?? nodes[0] ?? null;
  }

  function addImageNode({ name, ddImage, x, y, width, height }) {
    const index = nodes.filter((node) => node.type === '图片').length + 1;
    const imageWidth = Math.max(1, Math.round(width));
    const imageHeight = Math.max(1, Math.round(height));
    const node = {
      id: `Image${String(index).padStart(2, '0')}`,
      name,
      type: '图片',
      // 坐标允许超出 800×600；预览画布负责裁剪画面外的部分。
      x: Math.round(x),
      y: Math.round(y),
      width: imageWidth,
      height: imageHeight,
      ddImage,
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
      name: String(name || '按钮控件'),
      type: '按钮',
      x: Math.round(x),
      y: Math.round(y),
      width: Math.max(1, Math.round(width)),
      height: Math.max(1, Math.round(height)),
      componentId: String(componentId || ''),
      // 画布节点持有自己的配置副本，后续编辑该节点不会修改左侧控件模板或其他节点。
      buttonComponent: componentSnapshot ? structuredClone(componentSnapshot) : null,
      disabled: false,
      action: 'null',
    };
    nodes.push(node);
    return node;
  }

  // 字体节点只引用字体控件 ID；实际字形与样式由控件资源统一维护。
  function addFontNode({ name, componentId, componentSnapshot, x, y, width, height }) {
    const node = {
      id: createNodeId('Font'),
      name: String(name || '字体控件'),
      type: '文字',
      x: Math.round(x),
      y: Math.round(y),
      width: Math.max(1, Math.round(width)),
      height: Math.max(1, Math.round(height)),
      fontComponentId: String(componentId || ''),
      // 字体节点同样独立保存样式，避免多个已拖入文字控件相互联动。
      fontComponent: componentSnapshot ? structuredClone(componentSnapshot) : null,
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
      name: `${snapshot.name} 副本`,
      x: Math.round(snapshot.x + offsetX),
      y: Math.round(snapshot.y + offsetY),
    };
    nodes.push(node);
    return node;
  }

  // nodes 数组就是图层顺序：数组末尾是最前层。导出时再按这里的顺序自动生成绘制序号。
  function moveLayer(nodeId, delta) {
    const sourceIndex = nodes.findIndex((node) => node.id === nodeId);
    if (sourceIndex === -1 || !Number.isFinite(Number(delta))) return null;
    const targetIndex = Math.max(0, Math.min(nodes.length - 1, sourceIndex + Math.sign(Number(delta))));
    if (targetIndex === sourceIndex) return nodes[sourceIndex];
    const [node] = nodes.splice(sourceIndex, 1);
    nodes.splice(targetIndex, 0, node);
    return node;
  }

  function getLayerIndex(nodeId) {
    return nodes.findIndex((node) => node.id === nodeId);
  }

  function removeNode(nodeId) {
    const index = nodes.findIndex((node) => node.id === nodeId);
    if (index === -1) return null;
    return nodes.splice(index, 1)[0];
  }

  return Object.freeze({ nodes, getNode, getLayerIndex, addImageNode, addButtonNode, addFontNode, pasteNode, moveLayer, removeNode });
}

window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createSceneState });
})();
