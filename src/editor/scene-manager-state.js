// [DIY新增-Scenes 场景状态模块] 独立管理场景列表、命名校验、批量创建、切换及每个场景的编辑器状态。
(() => {
  function createSceneManagerState({
    initialScene,
    createSceneState,
    createLayerTreeState,
    maxBatchCount = 1000,
  }) {
    if (!initialScene?.sceneState || !initialScene?.layerTreeState) {
      throw new Error('initialScene must include sceneState and layerTreeState');
    }
    if (typeof createSceneState !== 'function' || typeof createLayerTreeState !== 'function') {
      throw new Error('Scene state factories are required');
    }

    const scenes = [{
      id: String(initialScene.id || 'scene_1'),
      name: String(initialScene.name || 'Page01'),
      sceneState: initialScene.sceneState,
      layerTreeState: initialScene.layerTreeState,
      activeNodeId: initialScene.activeNodeId && initialScene.sceneState.nodes.some((node) => node.id === initialScene.activeNodeId)
        ? initialScene.activeNodeId
        : null,
    }];
    // [DIY停用-内置场景身份] Page01 只是初始场景，原 ID 保护逻辑停用，避免阻止用户重命名。
    // const builtInSceneId = scenes[0].id;
    let activeSceneId = scenes[0].id;
    // [DIY新增-默认场景与数量上限] 默认场景使用稳定 ID，重命名或切换不改变初始入口场景。
    let defaultSceneId = scenes[0].id;
    const maxScenes = 30;
    const scenePageSize = 5;
    let nextSceneNumber = 2;

    // [DIY新增-场景名称校验] 场景名称仅允许汉字、英文字母、数字、下划线和连字符。
    function validateSceneName(value) {
      const name = String(value ?? '');
      if (!name || !name.trim()) return { valid: false, reason: 'empty', name };
      if (/["\u0000-\u001F\u007F-\u009F]/u.test(name)) {
        return { valid: false, reason: 'forbidden-character', name };
      }
      if (!/^[\p{Script=Han}A-Za-z0-9_-]+$/u.test(name)) {
        return { valid: false, reason: 'invalid-character', name };
      }
      return { valid: true, reason: null, name };
    }

    // [DIY新增-场景模板展开] 批量模式将 %d 从 1 开始替换；缺少占位符时自动追加 _%d。
    function buildSceneNames({ name, batch = false, count = 1 } = {}) {
      const template = String(name ?? '');
      if (!template || !template.trim()) return { ok: false, error: 'empty-name', names: [] };
      if (!batch) return { ok: true, names: [template] };

      const numericCount = Number(count);
      if (!Number.isInteger(numericCount) || numericCount < 1 || numericCount > maxBatchCount) {
        return { ok: false, error: 'invalid-count', names: [] };
      }
      const pattern = template.includes('%d') ? template : `${template}_%d`;
      const names = Array.from({ length: numericCount }, (_, index) => pattern.replace(/%d/g, String(index + 1)));
      return { ok: true, names };
    }

    // [DIY新增-场景列表读取] 对外只返回轻量列表，不暴露其他场景的可变节点数组。
    function getScenes() {
      return scenes.map((scene) => ({
        id: scene.id,
        name: scene.name,
        active: scene.id === activeSceneId,
        // [DIY新增-默认场景读取] 单一默认 ID 派生标记，Page01 与其他场景拥有同样的设置权限。
        isDefault: scene.id === defaultSceneId,
        // [DIY停用-内置场景标记] 所有场景均可重命名，不再向 UI 暴露内置身份。
        // isBuiltin: scene.id === builtInSceneId,
      }));
    }

    // [DIY新增-场景分页状态] 每页固定最多五项，页码超界安全夹取，页面本身不改动场景顺序。
    function getScenePage(pageIndex = 0) {
      const sceneCount = scenes.length;
      const pageCount = Math.max(1, Math.ceil(sceneCount / scenePageSize));
      const parsed = Number(pageIndex);
      const safePage = Number.isFinite(parsed) ? Math.max(0, Math.min(pageCount - 1, Math.trunc(parsed))) : 0;
      return {
        pageIndex: safePage,
        pageNumber: safePage + 1,
        pageCount,
        pageSize: scenePageSize,
        total: sceneCount,
        scenes: getScenes().slice(safePage * scenePageSize, (safePage + 1) * scenePageSize),
        canAddScene: sceneCount < maxScenes,
        maxScenes,
      };
    }

    // [DIY新增-设置唯一默认场景] 仅修改默认场景 ID，不切换画布也不更改节点属性。
    function setDefaultScene(sceneId) {
      const scene = scenes.find((entry) => entry.id === String(sceneId));
      if (!scene) return { ok: false, error: 'scene-not-found', defaultSceneId };
      defaultSceneId = scene.id;
      return { ok: true, error: null, defaultSceneId };
    }

    // [DIY新增-默认场景元数据] 供后续 DLL JSON 导出读取；此处只返回编辑器数据，不生成或修改运行时 JSON。
    function getSceneData() {
      return {
        defaultSceneId,
        defaultSceneName: scenes.find((scene) => scene.id === defaultSceneId)?.name ?? null,
        scenes: getScenes().map(({ id, name, isDefault }) => ({ id, name, isDefault })),
      };
    }

    // [DIY新增-当前场景读取] 当前场景记录持有独立 Scene state、图层树与选中节点 ID。
    function getActiveScene() {
      return scenes.find((scene) => scene.id === activeSceneId) ?? null;
    }

    // [DIY删除依赖扫描] 场景菜单只公开轻量元信息；跨场景扫描条件体、按钮动作等编辑数据时，
    // 必须通过此受控遍历入口读取真实节点，不能误用 getScenes() 导致删除引用被漏检。
    function forEachNode(callback, { excludeSceneId = null } = {}) {
      scenes.forEach((scene) => {
        if (scene.id === String(excludeSceneId ?? '')) return;
        scene.sceneState.nodes.forEach((node) => callback(scene, node));
      });
    }

    // [DIY新增-形状贴图资源同步] 形状资源换色或改尺寸时，所有场景中引用它的画布节点
    // 必须换用新生成的 SVG URL；资源卡片 URL 已回收，不能让旧节点继续指向旧 URL。
    function refreshImageResourcePreview(resourceId, objectUrl) {
      let updatedCount = 0;
      scenes.forEach((scene) => {
        scene.sceneState.nodes.forEach((node) => {
          if (node.type !== '图片' || String(node.ddImage) !== String(resourceId)) return;
          node.previewUrl = objectUrl;
          node.framePreviewUrl = null;
          node.ddImageStatus = null;
          updatedCount += 1;
        });
      });
      return updatedCount;
    }

    // [DIY新增-画布按钮本地贴图同步] 画布按钮保存独立控件快照；形状/自定义贴图的
    // 历史恢复都必须刷新状态贴图和子贴图，不能只更新左侧按钮模板。
    function refreshButtonImageResourceReference(resourceId, source) {
      if (!source?.objectUrl) return 0;
      let updatedCount = 0;
      scenes.forEach((scene) => {
        scene.sceneState.nodes.forEach((node) => {
          if (node.type !== '按钮' || !node.buttonComponent) return;
          const component = node.buttonComponent;
          let changed = false;
          const images = {};
          Object.entries(component.images ?? {}).forEach(([state, image]) => {
            if (['shapes', 'custom'].includes(image?.source) && String(image.resourceId) === String(resourceId)) {
              images[state] = { ...image, name: source.name, objectUrl: source.objectUrl, ownsObjectUrl: false };
              changed = true;
              updatedCount += 1;
            } else {
              images[state] = image;
            }
          });
          const children = (component.children ?? []).map((child) => {
            const image = child.image;
            if (!['shapes', 'custom'].includes(image?.source) || String(image.resourceId) !== String(resourceId)) return child;
            changed = true;
            updatedCount += 1;
            return { ...child, image: { ...image, name: source.name, objectUrl: source.objectUrl, ownsObjectUrl: false } };
          });
          if (changed) node.buttonComponent = { ...component, images, children };
        });
      });
      return updatedCount;
    }

    // [DIY资源删除防护] 与左侧按钮模板一样，画布按钮也可能持有形状或自定义贴图快照。
    // 删除前应统一统计，避免回收 URL 后留下白框或失效贴图。
    function countButtonImageResourceReferences(resourceId) {
      return scenes.reduce((total, scene) => total + scene.sceneState.nodes.reduce((count, node) => {
        if (node.type !== '按钮' || !node.buttonComponent) return count;
        const stateCount = Object.values(node.buttonComponent.images ?? {}).filter((image) => (
          ['shapes', 'custom'].includes(image?.source) && String(image.resourceId) === String(resourceId)
        )).length;
        const childCount = (node.buttonComponent.children ?? []).filter((child) => (
          ['shapes', 'custom'].includes(child.image?.source) && String(child.image.resourceId) === String(resourceId)
        )).length;
        return count + stateCount + childCount;
      }, 0), 0);
    }

    // [DIY新增-形状贴图资源删除] 资源被确认删除时一并移除各场景引用节点，
    // 同步图层树及选中项，避免留下无法显示、无法继续编辑的失效贴图节点。
    function removeImageNodesByResourceId(resourceId) {
      let removedCount = 0;
      scenes.forEach((scene) => {
        const removedIds = new Set(scene.sceneState.nodes
          .filter((node) => node.type === '图片' && String(node.ddImage) === String(resourceId))
          .map((node) => String(node.id)));
        if (!removedIds.size) return;
        scene.sceneState.nodes.splice(0, scene.sceneState.nodes.length, ...scene.sceneState.nodes.filter((node) => !removedIds.has(String(node.id))));
        scene.layerTreeState.syncNodes(scene.sceneState.nodes);
        if (removedIds.has(String(scene.activeNodeId))) {
          scene.activeNodeId = scene.sceneState.nodes[0]?.id ?? null;
        }
        removedCount += removedIds.size;
      });
      return removedCount;
    }

    // [DIY新增-场景切换] 仅切换活动场景指针，保留各场景自己的节点、图层树和选中状态。
    function switchScene(sceneId) {
      const target = scenes.find((scene) => scene.id === String(sceneId));
      if (!target) return null;
      activeSceneId = target.id;
      return target;
    }

    // [DIY修正-场景重命名] 包括初始 Page01 在内的所有场景，统一校验名称并排除自身检查重名。
    function renameScene(sceneId, nextName) {
      const target = scenes.find((scene) => scene.id === String(sceneId));
      if (!target) return { ok: false, error: 'scene-not-found', scene: null };
      // [DIY停用-内置场景限制] 默认 Page01 允许重命名，与所有新建场景执行相同校验。
      // if (target.id === builtInSceneId) return { ok: false, error: 'builtin-scene', scene: { id: target.id, name: target.name } };

      const validation = validateSceneName(nextName);
      if (!validation.valid) {
        return {
          ok: false,
          error: validation.reason === 'empty' ? 'empty-name' : 'invalid-name',
          scene: { id: target.id, name: target.name },
        };
      }
      if (scenes.some((scene) => scene.id !== target.id && scene.name === validation.name)) {
        return { ok: false, error: 'duplicate-name', scene: { id: target.id, name: target.name } };
      }

      const previousName = target.name;
      target.name = validation.name;
      // [DIY新增-场景根图层名称同步] 根图层标题跟随场景名称，节点顺序与文件夹内容保持不变。
      target.layerTreeState.renameRoot?.(target.name);
      return {
        ok: true,
        error: null,
        previousName,
        scene: { id: target.id, name: target.name },
      };
    }

    // [DIY新增-独立场景删除接口] 删除指定场景及其完整编辑状态；至少保留一个场景，活动场景删除后优先接管原位置的下一项。
    function deleteScene(sceneId) {
      const targetIndex = scenes.findIndex((scene) => scene.id === String(sceneId));
      if (targetIndex < 0) {
        return {
          ok: false,
          error: 'scene-not-found',
          activeChanged: false,
          defaultChanged: false,
          activeScene: getActiveScene(),
          activeSceneId,
          defaultSceneId,
          total: scenes.length,
        };
      }
      if (scenes.length <= 1) {
        return {
          ok: false,
          error: 'last-scene',
          activeChanged: false,
          defaultChanged: false,
          activeScene: getActiveScene(),
          activeSceneId,
          defaultSceneId,
          total: scenes.length,
        };
      }

      const [deletedScene] = scenes.splice(targetIndex, 1);
      const activeChanged = activeSceneId === deletedScene.id;
      const defaultChanged = defaultSceneId === deletedScene.id;

      // [DIY新增-删除当前场景邻接切换] 删除后原索引位置优先对应下一个场景；若已到末尾则回退到上一个。
      if (activeChanged) {
        const nextActiveIndex = Math.min(targetIndex, scenes.length - 1);
        activeSceneId = scenes[nextActiveIndex].id;
      }

      // [DIY新增-删除默认场景回退] 默认场景被删除时，以删除后当前正在编辑的场景作为新默认场景。
      if (defaultChanged) defaultSceneId = activeSceneId;

      const activeScene = getActiveScene();
      return {
        ok: true,
        error: null,
        deletedScene: { id: deletedScene.id, name: deletedScene.name },
        deletedIndex: targetIndex,
        activeChanged,
        defaultChanged,
        activeScene,
        activeSceneId,
        defaultSceneId,
        total: scenes.length,
      };
    }

    // [DIY新增-场景选中状态] 只记录当前场景中真实存在的节点；null 表示当前场景无选中项。
    function setActiveNodeId(nodeId) {
      const active = getActiveScene();
      if (!active) return null;
      active.activeNodeId = nodeId != null && active.sceneState.nodes.some((node) => node.id === nodeId)
        ? nodeId
        : null;
      return active.activeNodeId;
    }

    // [DIY新增-批量场景创建] 先校验所有名称及全部重名冲突，完全通过后才创建任何场景。
    function createScenes({ name, batch = false, count = 1 } = {}) {
      const generated = buildSceneNames({ name, batch, count });
      if (!generated.ok) {
        return { ok: false, error: generated.error, invalidNames: [], duplicateNames: [], scenes: [] };
      }
      // [DIY新增-场景总数限制] 包括默认场景最多 30 个，批量超限时整批拒绝且不改变活动场景。
      if (scenes.length + generated.names.length > maxScenes) {
        return { ok: false, error: 'scene-limit', invalidNames: [], duplicateNames: [], scenes: [], maxScenes };
      }

      const validation = generated.names.map((sceneName) => ({
        sceneName,
        result: validateSceneName(sceneName),
      }));
      const invalidNames = validation
        .filter((entry) => !entry.result.valid)
        .map((entry) => entry.sceneName);

      const existingNames = new Set(scenes.map((scene) => scene.name));
      const seenNames = new Set();
      const duplicateNames = [];
      validation.forEach(({ result }) => {
        if (!result.valid) return;
        if (existingNames.has(result.name) || seenNames.has(result.name)) {
          if (!duplicateNames.includes(result.name)) duplicateNames.push(result.name);
        }
        seenNames.add(result.name);
      });
      if (invalidNames.length || duplicateNames.length) {
        return {
          ok: false,
          error: invalidNames.length ? 'invalid-name' : 'duplicate-name',
          invalidNames,
          duplicateNames,
          scenes: [],
        };
      }

      // [DIY新增-场景实例初始化] 新场景使用空节点数组，图层树也从空根层开始。
      const createdScenes = validation.map(({ result }) => {
        const id = `scene_${nextSceneNumber}`;
        nextSceneNumber += 1;
        const sceneState = createSceneState({ nodes: [] });
        const layerTreeState = createLayerTreeState({ nodes: sceneState.nodes, rootName: result.name });
        return {
          id,
          name: result.name,
          sceneState,
          layerTreeState,
          activeNodeId: null,
        };
      });

      scenes.push(...createdScenes);
      activeSceneId = createdScenes[0].id;
      return {
        ok: true,
        error: null,
        invalidNames: [],
        duplicateNames: [],
        scenes: createdScenes.map(({ id, name }) => ({ id, name })),
        activeScene: getActiveScene(),
      };
    }

    // [DIY新增-工程历史快照导出] 快照覆盖场景节点、图层树、默认场景、活动场景与每场景选中节点。
    function getSnapshot() {
      return {
        scenes: scenes.map((scene) => ({
          id: scene.id,
          name: scene.name,
          nodes: structuredClone(scene.sceneState.nodes),
          layerTree: scene.layerTreeState.getTree(),
          activeNodeId: scene.activeNodeId,
        })),
        activeSceneId,
        defaultSceneId,
        nextSceneNumber,
      };
    }

    // [DIY新增-工程历史快照恢复] 原地替换管理器内部场景集合，调用方随后刷新当前画布引用。
    function restoreSnapshot(snapshot) {
      if (!snapshot || !Array.isArray(snapshot.scenes) || !snapshot.scenes.length) return false;
      const restored = snapshot.scenes.map((entry) => {
        const sceneState = createSceneState({ nodes: structuredClone(entry.nodes || []) });
        const layerTreeState = createLayerTreeState({ nodes: sceneState.nodes, rootName: entry.name });
        if (entry.layerTree) layerTreeState.restoreTree?.(entry.layerTree);
        const activeNodeId = entry.activeNodeId && sceneState.nodes.some((node) => node.id === entry.activeNodeId)
          ? entry.activeNodeId : null;
        return { id: String(entry.id), name: String(entry.name), sceneState, layerTreeState, activeNodeId };
      });
      scenes.splice(0, scenes.length, ...restored);
      activeSceneId = restored.some((scene) => scene.id === snapshot.activeSceneId)
        ? snapshot.activeSceneId : restored[0].id;
      defaultSceneId = restored.some((scene) => scene.id === snapshot.defaultSceneId)
        ? snapshot.defaultSceneId : activeSceneId;
      const idNumbers = restored.map((scene) => Number(String(scene.id).match(/^scene_(\d+)$/)?.[1] || 0));
      nextSceneNumber = Math.max(Number(snapshot.nextSceneNumber) || 1, ...idNumbers.map((number) => number + 1));
      return true;
    }

    // [DIY新增-Scenes 状态接口] 只暴露场景级操作与工程历史快照接口。
    return Object.freeze({
      validateSceneName,
      buildSceneNames,
      getScenes,
      // [DIY新增-场景菜单状态接口] 分页、数量上限、唯一默认场景供合并后的下拉面板使用。
      getScenePage,
      getSceneData,
      setDefaultScene,
      getDefaultSceneId: () => defaultSceneId,
      getActiveScene,
      forEachNode,
      refreshImageResourcePreview,
      refreshButtonImageResourceReference,
      countButtonImageResourceReferences,
      removeImageNodesByResourceId,
      switchScene,
      // [DIY新增-场景重命名接口] 只改场景名称及其图层根标签，不改变活动场景或 Scene 节点。
      renameScene,
      // [DIY新增-场景删除公开接口] 场景移除与活动/默认场景回退均由状态模块负责。
      deleteScene,
      setActiveNodeId,
      createScenes,
      // [DIY新增-工程历史快照接口] 不提供持久化，仅用于本次浏览器会话撤回/重做。
      getSnapshot,
      restoreSnapshot,
    });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createSceneManagerState });
})();
