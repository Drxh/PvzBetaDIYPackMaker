(() => {
  // 按钮编辑器与场景预览共用的纯渲染层级：每个逻辑层预留三个 z-index，
  // 主节点的图片与状态文字不会再和相邻子控件取得相同层级。
  function getButtonLayerRenderOrder(layers) {
    return (Array.isArray(layers) ? layers : []).map((layer, index) => Object.freeze({
      layer,
      index,
      zIndex: index * 3 + 1,
    }));
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { getButtonLayerRenderOrder });
})();
