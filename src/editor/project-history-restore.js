// [DIY新增-工程历史恢复协调模块] 统一恢复各状态库，并返回恢复后重新获取的场景/节点/图层引用。
(() => {
  function snapshotsEqual(left, right) {
    return JSON.stringify(left ?? null) === JSON.stringify(right ?? null);
  }

  function restoreProjectHistoryState(snapshot, previousSnapshot, {
    sceneManager,
    variableLibrary,
    buttonComponentLibrary,
    fontComponentLibrary,
    shapeAssetLibrary,
  } = {}) {
    if (!snapshot?.scenes?.scenes?.length || !sceneManager?.restoreSnapshot) return null;

    const changed = {
      variables: !snapshotsEqual(previousSnapshot?.variables, snapshot.variables),
      buttonComponents: !snapshotsEqual(previousSnapshot?.buttonComponents, snapshot.buttonComponents),
      fontComponents: !snapshotsEqual(previousSnapshot?.fontComponents, snapshot.fontComponents),
      shapeAssets: !snapshotsEqual(previousSnapshot?.shapeAssets, snapshot.shapeAssets),
    };

    // [DIY新增-历史场景模型强制恢复] 每次都由场景快照重建 Scene 与图层树，避免调用方继续持有旧对象引用。
    if (sceneManager.restoreSnapshot(snapshot.scenes) === false) return null;

    // [DIY新增-历史变量按需恢复] 仅当变量快照实际变化时才替换 Save / Data / Config。
    if (changed.variables && variableLibrary?.restoreSnapshot(snapshot.variables) === false) return null;
    // [DIY新增-历史按钮库按需恢复] 未变化时不替换控件库对象，减少无意义的资源引用抖动。
    if (changed.buttonComponents && buttonComponentLibrary?.restoreSnapshot(snapshot.buttonComponents) === false) return null;
    // [DIY新增-历史文字库按需恢复] 未变化时保留现有文字控件实例。
    if (changed.fontComponents && fontComponentLibrary?.restoreSnapshot(snapshot.fontComponents) === false) return null;
    // [DIY新增-历史形状库按需恢复] 仅形状定义变化时重建 SVG Object URL，避免重复撤销/重做释放当前 URL。
    if (changed.shapeAssets && shapeAssetLibrary?.restoreSnapshot(snapshot.shapeAssets) === false) return null;

    const activeScene = sceneManager.getActiveScene();
    if (!activeScene?.sceneState || !activeScene?.layerTreeState) return null;

    return {
      ok: true,
      activeScene,
      sceneState: activeScene.sceneState,
      layerTreeState: activeScene.layerTreeState,
      activeNodeId: activeScene.activeNodeId,
      activeSceneId: activeScene.id,
      defaultSceneId: sceneManager.getDefaultSceneId?.() ?? snapshot.scenes.defaultSceneId ?? null,
      changed,
    };
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { restoreProjectHistoryState });
})();
