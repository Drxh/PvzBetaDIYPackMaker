(() => {
  // 仅保存编辑器显示和交互偏好，不参与 Scenes JSON 导出。
  function createCanvasPreferences({ gridSize = 20, gridOpacity = 50, showGrid = true, gridInFront = true, snapMode = 'both' } = {}) {
    const gridSizes = Object.freeze([10, 20, 40, 80]);
    let gridIndex = Math.max(0, gridSizes.indexOf(gridSize));
    let gridVisible = showGrid;
    let currentGridInFront = Boolean(gridInFront);
    let currentGridOpacity = Math.max(0, Math.min(100, Number(gridOpacity) || 0));
    let currentSnapMode = ['off', 'grid', 'controls', 'both'].includes(snapMode) ? snapMode : 'both';

    function snap(value) {
      // 网格吸附直接使用当前选择的网格间隔。
      return gridVisible && (currentSnapMode === 'grid' || currentSnapMode === 'both')
        ? Math.round(value / gridSizes[gridIndex]) * gridSizes[gridIndex]
        : value;
    }

    function setGridSize(value) {
      if (value === 'off') {
        gridVisible = false;
        return false;
      }
      const index = gridSizes.indexOf(Number(value));
      if (index === -1) return gridVisible;
      gridIndex = index;
      gridVisible = true;
      return true;
    }

    function setGridOpacity(value) {
      const parsed = Number(value);
      if (!Number.isFinite(parsed)) return currentGridOpacity;
      currentGridOpacity = Math.max(0, Math.min(100, Math.round(parsed)));
      return currentGridOpacity;
    }

    function setGridInFront(value) {
      currentGridInFront = Boolean(value);
      return currentGridInFront;
    }

    function setSnapMode(value) {
      if (['off', 'grid', 'controls', 'both'].includes(value)) currentSnapMode = value;
      return currentSnapMode;
    }

    return Object.freeze({
      get gridSize() { return gridSizes[gridIndex]; },
      get gridVisible() { return gridVisible; },
      get gridInFront() { return currentGridInFront; },
      get gridOpacity() { return currentGridOpacity; },
      get snapEnabled() { return currentSnapMode !== 'off'; },
      get gridSnapEnabled() { return gridVisible && (currentSnapMode === 'grid' || currentSnapMode === 'both'); },
      get gridSnapSelected() { return currentSnapMode === 'grid' || currentSnapMode === 'both'; },
      get controlSnapEnabled() { return currentSnapMode === 'controls' || currentSnapMode === 'both'; },
      get controlSnapSelected() { return currentSnapMode === 'controls' || currentSnapMode === 'both'; },
      get snapMode() { return currentSnapMode; },
      snap,
      setGridSize,
      setGridOpacity,
      setGridInFront,
      setSnapMode,
    });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createCanvasPreferences });
})();
