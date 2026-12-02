// [DIY新增-工程历史资源面板刷新模块] 仅刷新历史快照实际影响的资源目录，原生/自定义贴图不因历史恢复重建。
(() => {
  function snapshotsEqual(left, right) {
    return JSON.stringify(left ?? null) === JSON.stringify(right ?? null);
  }

  function createProjectHistoryResourceRefresh({
    getUiState,
    restoreUiState,
    refreshVariablePanel,
    renderers = {},
  } = {}) {
    if (typeof getUiState !== 'function' || typeof restoreUiState !== 'function') {
      throw new Error('Project history resource refresh requires UI state callbacks');
    }

    function refresh({ before, after, activeFolder } = {}) {
      const changed = {
        variables: !snapshotsEqual(before?.variables, after?.variables),
        shapes: !snapshotsEqual(before?.shapeAssets, after?.shapeAssets),
        customAssets: !snapshotsEqual(before?.customAssets, after?.customAssets),
        buttons: !snapshotsEqual(before?.buttonComponents, after?.buttonComponents),
        fonts: !snapshotsEqual(before?.fontComponents, after?.fontComponents),
      };
      const uiState = getUiState();
      const folder = activeFolder ?? uiState.activeResourceFolder ?? 'root';

      // [DIY修复-变量历史刷新导航状态] 变量列表重绘也可能改变共享资源列表的滚动位置/视图类；
      // 与其他资源目录一样，重绘后必须恢复用户原有搜索、视图和滚动状态。
      if (changed.variables && refreshVariablePanel?.()) {
        restoreUiState(uiState);
        return 'variables';
      }

      let action = 'none';
      const searchActive = Boolean(uiState.assetSearchQuery) && !uiState.pinnedButtonComponentId;

      // [DIY新增-搜索结果局部刷新] 搜索结果仅在历史控制的资源数据变化时刷新；渲染器负责复用原生/自定义 DOM 节点。
      if (searchActive && (changed.shapes || changed.customAssets || changed.buttons)) {
        action = 'search-results';
      } else if (folder === 'custom' && changed.customAssets) {
        action = 'custom';
      } else if (folder === 'shapes' && changed.shapes) {
        action = 'shapes';
      } else if (folder === 'button' && changed.buttons) {
        action = 'buttons';
      } else if (folder === 'text' && changed.fonts) {
        action = 'fonts';
      } else if (folder === 'images' && (changed.shapes || changed.customAssets)) {
        action = 'images-summary';
      } else if (folder === 'root' && (changed.shapes || changed.customAssets || changed.buttons || changed.fonts)) {
        action = 'root-summary';
      }

      if (action === 'none') return action;
      const render = renderers[action];
      if (typeof render !== 'function') return 'none';

      render();
      // [DIY新增-资源面板导航状态恢复] 资源渲染后恢复目录、搜索（含双引号精确搜索）、视图和滚动位置。
      restoreUiState(uiState);
      return action;
    }

    return Object.freeze({ refresh });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createProjectHistoryResourceRefresh });
})();
