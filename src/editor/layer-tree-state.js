// [DIY新增-图层树状态模块] 仅管理编辑器图层面板中的文件夹关系与扁平绘制顺序，不写入 Scene JSON 或节点属性。
(() => {
  function createLayerTreeState({ nodes = [], rootName = 'Page01' } = {}) {
    const root = {
      id: '__layer_tree_root__',
      kind: 'root',
      name: String(rootName || 'Page01'),
      expanded: true,
      children: [],
    };
    let nextFolderId = 1;
    let nextFolderNumber = 1;

    // [DIY新增-图层树状态模块] 通过节点/文件夹 ID 定位树项，避免保存对 Scene 节点对象的副本。
    function findEntry(entryId, entries = root.children) {
      for (const entry of entries) {
        if (entry.id === entryId) return entry;
        if (entry.kind === 'folder') {
          const nested = findEntry(entryId, entry.children);
          if (nested) return nested;
        }
      }
      return null;
    }

    // [DIY新增-图层树状态模块] 返回树项所在的直接父级及数组索引，供同级排序和文件夹提升使用。
    function findParent(entryId, entries = root.children, parent = root) {
      const index = entries.findIndex((entry) => entry.id === entryId);
      if (index >= 0) return { parent, entries, index, entry: entries[index] };
      for (const entry of entries) {
        if (entry.kind !== 'folder') continue;
        const nested = findParent(entryId, entry.children, entry);
        if (nested) return nested;
      }
      return null;
    }

    // [DIY新增-图层树状态模块] 判断目标父级是否位于待移动文件夹内部，用于阻止自我嵌套与循环引用。
    function containsEntry(entry, targetId) {
      if (!entry || !targetId) return false;
      if (entry.id === targetId) return true;
      return entry.kind === 'folder' && entry.children.some((child) => containsEntry(child, targetId));
    }

    // [DIY新增-图层树状态模块] 递归清除已从 Scene 删除的节点；文件夹和剩余节点顺序保持不变。
    function pruneMissingNodes(entries, liveNodeIds) {
      for (let index = entries.length - 1; index >= 0; index -= 1) {
        const entry = entries[index];
        if (entry.kind === 'node' && !liveNodeIds.has(entry.id)) {
          entries.splice(index, 1);
        } else if (entry.kind === 'folder') {
          pruneMissingNodes(entry.children, liveNodeIds);
        }
      }
    }

    // [DIY新增-图层树状态模块] 兼容旧 Scene：没有文件夹字段时，将尚未登记的节点追加到根图层。
    function syncNodes(sceneNodes = []) {
      const liveNodeIds = new Set(sceneNodes.map((node) => String(node.id)));
      pruneMissingNodes(root.children, liveNodeIds);
      const knownNodeIds = new Set();
      const collectKnown = (entries) => {
        entries.forEach((entry) => {
          if (entry.kind === 'node') knownNodeIds.add(entry.id);
          else collectKnown(entry.children);
        });
      };
      collectKnown(root.children);
      sceneNodes.forEach((node) => {
        const id = String(node.id);
        if (id && !knownNodeIds.has(id)) {
          root.children.push({ id, kind: 'node' });
          knownNodeIds.add(id);
        }
      });
      return getFlattenedNodeIds();
    }

    // [DIY新增-场景重命名同步] 场景名称变更时同步图层面板根行名称，不修改任何节点或文件夹。
    function renameRoot(nextName) {
      const name = String(nextName ?? '');
      if (!name) return false;
      root.name = name;
      return true;
    }

    // [DIY新增-图层树状态模块] 以底层到顶层的顺序扁平化节点；文件夹自身不进入画布节点数组。
    function getFlattenedNodeIds(entries = root.children, result = []) {
      entries.forEach((entry) => {
        if (entry.kind === 'node') result.push(entry.id);
        else getFlattenedNodeIds(entry.children, result);
      });
      return result;
    }

    // [DIY新增-图层树状态模块] 生成仅供 UI 读取的树快照，避免图层渲染代码直接修改内部树结构。
    function cloneEntry(entry) {
      return entry.kind === 'folder'
        ? { id: entry.id, kind: 'folder', name: entry.name, expanded: entry.expanded, children: entry.children.map(cloneEntry) }
        : { id: entry.id, kind: 'node' };
    }

    // [DIY新增-图层树状态模块] 收集当前所有文件夹名称，保证自动命名时跳过已存在的同名文件夹。
    function folderNameExists(name, entries = root.children) {
      return entries.some((entry) => entry.kind === 'folder'
        && (entry.name === name || folderNameExists(name, entry.children)));
    }

    // [DIY新增-图层树状态模块] 新建文件夹默认放在根层最顶端，名称按“文件夹 N”递增且不重复。
    function createFolder() {
      let name = '';
      while (!name || folderNameExists(name)) {
        name = `文件夹 ${nextFolderNumber}`;
        nextFolderNumber += 1;
      }
      const folder = {
        id: `__layer_folder_${nextFolderId}__`,
        kind: 'folder',
        name,
        expanded: true,
        children: [],
      };
      nextFolderId += 1;
      root.children.push(folder);
      return cloneEntry(folder);
    }

    // [DIY新增-图层树状态模块] 重命名只修改面板文件夹名称，不触碰任何 Scene 节点字段。
    function renameFolder(folderId, nextName) {
      const folder = findEntry(folderId);
      const name = String(nextName ?? '').trim();
      if (!folder || folder.kind !== 'folder' || !name) return false;
      folder.name = name;
      return true;
    }

    // [DIY新增-图层树状态模块] 展开/折叠仅改变面板可见子项，不改变扁平绘制顺序。
    function toggleFolder(folderId) {
      const folder = findEntry(folderId);
      if (!folder || folder.kind !== 'folder') return false;
      folder.expanded = !folder.expanded;
      return folder.expanded;
    }

    // [DIY新增-选中节点自动展开] 从画布或其他入口定位节点时，展开其所有祖先文件夹。
    // 这只是图层面板导航状态：不改变节点顺序、父子关系或绘制结果，也不应单独写入工程历史。
    function expandAncestorFolders(entryId) {
      let parent = findParent(entryId)?.parent ?? null;
      let changed = false;
      while (parent && parent !== root) {
        if (parent.kind === 'folder' && !parent.expanded) {
          parent.expanded = true;
          changed = true;
        }
        parent = findParent(parent.id)?.parent ?? null;
      }
      return changed;
    }

    // [DIY新增-图层树状态模块] 删除文件夹时在原父级位置插入子项，保留所有节点及其相对绘制顺序。
    function deleteFolder(folderId) {
      const located = findParent(folderId);
      if (!located || located.entry.kind !== 'folder') return false;
      located.entries.splice(located.index, 1, ...located.entry.children);
      return true;
    }

    // [DIY新增-图层树状态模块] 校验拖放目标；文件夹不能移动到自身或其任何后代内部/同级位置。
    function canMoveEntry(entryId, targetId, position) {
      const source = findEntry(entryId);
      if (!source) return false;

      let destinationParent = null;
      if (targetId === root.id) {
        if (position !== 'inside') return false;
        destinationParent = root;
      } else {
        const target = findEntry(targetId);
        if (!target || target === source) return false;
        if (position === 'inside') {
          if (target.kind !== 'folder') return false;
          destinationParent = target;
        } else if (position === 'before' || position === 'after') {
          destinationParent = findParent(target.id)?.parent ?? null;
        } else {
          return false;
        }
      }

      if (!destinationParent) return false;
      if (source.kind === 'folder' && destinationParent !== root && containsEntry(source, destinationParent.id)) return false;
      return true;
    }

    // [DIY新增-图层树状态模块] 拖放位置按面板视觉方向解释：before 表示目标上方（更高层），after 表示目标下方。
    function moveEntry(entryId, targetId, position) {
      if (!canMoveEntry(entryId, targetId, position)) return false;
      const sourceLocation = findParent(entryId);
      if (!sourceLocation) return false;
      const source = sourceLocation.entry;
      const sourceParent = sourceLocation.parent;
      const sourceIndex = sourceLocation.index;

      let destinationParent = null;
      let target = null;
      if (targetId === root.id && position === 'inside') {
        destinationParent = root;
      } else {
        target = findEntry(targetId);
        destinationParent = position === 'inside' ? target : findParent(targetId)?.parent ?? null;
      }
      if (!destinationParent) return false;

      sourceLocation.entries.splice(sourceIndex, 1);
      if (position === 'inside') {
        destinationParent.children.push(source);
      } else {
        const targetIndex = destinationParent.children.indexOf(target);
        if (targetIndex < 0) {
          sourceParent.children.splice(sourceIndex, 0, source);
          return false;
        }
        const insertIndex = position === 'before' ? targetIndex + 1 : targetIndex;
        destinationParent.children.splice(insertIndex, 0, source);
      }

      const finalParent = findParent(entryId)?.parent;
      const finalIndex = findParent(entryId)?.index ?? -1;
      return finalParent !== sourceParent || finalIndex !== sourceIndex;
    }

    // [DIY新增-图层树状态模块] + / - 只在当前节点的直接父级内调整，不会跨入或离开文件夹。
    function moveNodeInParent(nodeId, delta) {
      const located = findParent(nodeId);
      if (!located || located.entry.kind !== 'node' || !Number.isFinite(Number(delta))) return false;
      const targetIndex = Math.max(0, Math.min(located.entries.length - 1, located.index + Math.sign(Number(delta))));
      if (targetIndex === located.index) return false;
      const [nodeEntry] = located.entries.splice(located.index, 1);
      located.entries.splice(targetIndex, 0, nodeEntry);
      return true;
    }

    // [DIY新增-图层树状态模块] 返回指定节点的同级父级 ID，便于测试与 UI 状态检查。
    function getParentId(entryId) {
      return findParent(entryId)?.parent.id ?? null;
    }

    // [DIY新增-图层树状态模块] 统计文件夹内所有 Scene 节点数量，仅用于图层行的轻量提示。
    function countNodes(entries) {
      return entries.reduce((count, entry) => count + (entry.kind === 'node' ? 1 : countNodes(entry.children)), 0);
    }

    // [DIY新增-图层树状态模块] 暴露只读树快照和最小编辑接口；Scene 节点本身仍由 scene-state 管理。
    function getTree() {
      return { id: root.id, kind: 'root', name: root.name, expanded: root.expanded, children: root.children.map(cloneEntry) };
    }

    // [DIY新增-工程历史快照恢复] 恢复图层/文件夹结构，并重建自增 ID，避免撤回后新文件夹发生 ID 冲突。
    function restoreTree(snapshot) {
      if (!snapshot || !Array.isArray(snapshot.children)) return false;
      root.name = String(snapshot.name || root.name);
      root.expanded = snapshot.expanded !== false;
      root.children = snapshot.children.map(cloneEntry);
      let maxFolderId = 0;
      let maxFolderNumber = 0;
      const scan = (entries) => entries.forEach((entry) => {
        if (entry.kind !== 'folder') return;
        const idMatch = String(entry.id).match(/__layer_folder_(\d+)__/);
        const nameMatch = String(entry.name).match(/^文件夹 (\d+)$/);
        if (idMatch) maxFolderId = Math.max(maxFolderId, Number(idMatch[1]));
        if (nameMatch) maxFolderNumber = Math.max(maxFolderNumber, Number(nameMatch[1]));
        scan(entry.children || []);
      });
      scan(root.children);
      nextFolderId = maxFolderId + 1;
      nextFolderNumber = maxFolderNumber + 1;
      return true;
    }

    // [DIY新增-图层树状态模块] 按当前树结构计算节点的全局绘制索引，数组末项为最高层。
    function getLayerIndex(nodeId) {
      return getFlattenedNodeIds().indexOf(String(nodeId));
    }

    syncNodes(nodes);
    return Object.freeze({
      rootId: root.id,
      syncNodes,
      getTree,
      // [DIY新增-工程历史快照接口] 恢复图层文件夹结构。
      restoreTree,
      // [DIY新增-场景重命名接口] 仅允许管理器更新根图层显示名称。
      renameRoot,
      getFlattenedNodeIds,
      getLayerIndex,
      getParentId,
      countNodes,
      createFolder,
      renameFolder,
      toggleFolder,
      expandAncestorFolders,
      deleteFolder,
      canMoveEntry,
      moveEntry,
      moveNodeInParent,
    });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createLayerTreeState });
})();
