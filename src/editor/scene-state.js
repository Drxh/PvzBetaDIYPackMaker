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
      drawOrder: 10,
      ddImage,
      hoverDDImage: null,
      action: 'null',
    };
    nodes.push(node);
    return node;
  }

  // 按钮节点引用资源库中的按钮控件；不会复制四种状态贴图，避免资源与节点数据脱节。
  function addButtonNode({ name, componentId, x, y, width, height }) {
    const node = {
      id: createNodeId('Button'),
      name: String(name || '按钮控件'),
      type: '按钮',
      x: Math.round(x),
      y: Math.round(y),
      width: Math.max(1, Math.round(width)),
      height: Math.max(1, Math.round(height)),
      drawOrder: 10,
      componentId: String(componentId || ''),
      disabled: false,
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
      drawOrder: Number(snapshot.drawOrder) + 1,
    };
    nodes.push(node);
    return node;
  }

  function changeDrawOrder(nodeId, delta) {
    const node = getNode(nodeId);
    if (!node || !Number.isFinite(Number(delta))) return null;
    node.drawOrder = Math.max(0, Number(node.drawOrder) + Number(delta));
    return node;
  }

  function removeNode(nodeId) {
    const index = nodes.findIndex((node) => node.id === nodeId);
    if (index === -1) return null;
    return nodes.splice(index, 1)[0];
  }

  return Object.freeze({ nodes, getNode, addImageNode, addButtonNode, pasteNode, changeDrawOrder, removeNode });
}

window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createSceneState });
})();
