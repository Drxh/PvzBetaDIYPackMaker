// [DIY新增-工程历史状态模块] 仅管理本次编辑会话内的状态快照、历史游标、撤回/重做与分支截断。
(() => {
  function cloneSnapshot(value) {
    if (typeof structuredClone === 'function') return structuredClone(value);
    return JSON.parse(JSON.stringify(value));
  }

  // [DIY新增-撤回快捷键目标判断] 文本输入框、可编辑区域与原生 dialog 保留浏览器默认撤回行为。
  function resolveHistoryShortcut(event) {
    const target = event?.target;
    const tagName = String(target?.tagName || '').toLowerCase();
    if (['input', 'textarea', 'select'].includes(tagName) || target?.isContentEditable || target?.closest?.('dialog')) return null;
    if (!event?.ctrlKey || event.altKey || event.metaKey || String(event.key || '').toLowerCase() !== 'z') return null;
    return event.shiftKey ? 'redo' : 'undo';
  }

  // [DIY新增-工程历史事件控制器] 统一采集真实工程事件，并将连续输入/拖动合并为一次快照提交。
  function createProjectHistoryEventController({ document, history, capture, describe, onChange, isSuspended } = {}) {
    if (!document?.addEventListener || !history || typeof capture !== 'function') {
      throw new Error('Project history event controller requires document, history and capture');
    }
    let inputSnapshots = new WeakMap();
    let gestureSnapshot = null;
    let bound = false;

    // [DIY修复-历史恢复事件隔离] 恢复快照期间可能重建属性节点并触发浏览器事件；这些事件不能变成新编辑记录。
    function isRecordingSuspended() {
      return Boolean(isSuspended?.());
    }

    function commit(before, event) {
      if (!before || isRecordingSuspended()) return false;
      const after = capture();
      const label = typeof describe === 'function' ? describe(before, after, event) : '修改工程';
      // 游标只由撤回、重做、点击历史项和 record 推进；不能从当前画布快照反推，
      // 否则会覆盖用户刚刚选中的历史位置。
      const changed = history.record(label, after);
      if (changed) onChange?.();
      return changed;
    }

    // [DIY修复-历史导航指针事件隔离] 点击历史记录或页签是时间线导航，不启动工程手势快照。
    function isHistoryNavigationTarget(target) {
      return Boolean(target?.closest?.('[data-history-entry], [data-inspector-tab]'));
    }

    function handlePointerDown(event) {
      if (isRecordingSuspended()) {
        gestureSnapshot = null;
        return;
      }
      if (isHistoryNavigationTarget(event.target)) {
        gestureSnapshot = null;
        return;
      }
      gestureSnapshot = capture();
    }
    function handlePointerUp(event) {
      const before = gestureSnapshot;
      gestureSnapshot = null;
      if (isRecordingSuspended() || isHistoryNavigationTarget(event.target)) return;
      queueMicrotask(() => commit(before, event));
    }
    function handleInput(event) {
      if (isRecordingSuspended()) return;
      if (!inputSnapshots.has(event.target)) inputSnapshots.set(event.target, capture());
    }
    function handleChangeCapture(event) {
      if (isRecordingSuspended()) return;
      if (!inputSnapshots.has(event.target)) inputSnapshots.set(event.target, capture());
    }
    function finishInput(event) {
      const before = inputSnapshots.get(event.target);
      if (isRecordingSuspended()) {
        inputSnapshots.delete(event.target);
        return;
      }
      if (!before) return;
      inputSnapshots.delete(event.target);
      commit(before, event);
    }
    function handleKeydownCapture(event) {
      if (isRecordingSuspended()) return;
      if (resolveHistoryShortcut(event)) return;
      const target = event.target;
      const tagName = String(target?.tagName || '').toLowerCase();
      if (['input', 'textarea', 'select'].includes(tagName) || target?.isContentEditable || target?.closest?.('dialog')) return;
      if ((event.ctrlKey || event.altKey || event.metaKey)
        && !(event.ctrlKey && !event.altKey && !event.metaKey && String(event.key).toLowerCase() === 'v')) return;
      const before = capture();
      queueMicrotask(() => commit(before, event));
    }
    function handleDragStart() {
      if (isRecordingSuspended()) return;
      gestureSnapshot = capture();
    }
    function handleDrop(event) {
      if (isRecordingSuspended()) {
        gestureSnapshot = null;
        return;
      }
      const before = gestureSnapshot || capture();
      gestureSnapshot = null;
      queueMicrotask(() => commit(before, event));
    }
    function handleDragEnd(event) {
      const before = gestureSnapshot;
      gestureSnapshot = null;
      if (isRecordingSuspended()) return;
      queueMicrotask(() => commit(before, event));
    }

    // [DIY修复-历史导航悬挂事件清理] 点击时间线前丢弃旧输入/拖动基线，避免恢复后由延迟事件补记“修改工程”。
    function discardPending() {
      gestureSnapshot = null;
      inputSnapshots = new WeakMap();
    }

    function bind() {
      if (bound) return false;
      bound = true;
      document.addEventListener('pointerdown', handlePointerDown, true);
      document.addEventListener('pointerup', handlePointerUp);
      document.addEventListener('pointercancel', () => { gestureSnapshot = null; });
      document.addEventListener('input', handleInput, true);
      document.addEventListener('change', handleChangeCapture, true);
      document.addEventListener('change', finishInput);
      document.addEventListener('focusout', finishInput);
      // click 不作为通用历史入口：弹窗、资源卡和时间线的点击传播复杂，确定性操作由各自入口显式提交。
      document.addEventListener('keydown', handleKeydownCapture, true);
      document.addEventListener('dragstart', handleDragStart, true);
      document.addEventListener('drop', handleDrop);
      document.addEventListener('dragend', handleDragEnd);
      return true;
    }

    return Object.freeze({ bind, discardPending, get isBound() { return bound; } });
  }

  function createProjectHistory({ capture, restore, equals, maxEntries = 100 } = {}) {
    if (typeof capture !== 'function' || typeof restore !== 'function') {
      throw new Error('Project history requires capture and restore callbacks');
    }
    const limit = Math.max(1, Math.trunc(Number(maxEntries) || 100));
    let baseSnapshot = cloneSnapshot(capture());
    let entries = [];
    let cursor = 0;
    let nextId = 1;
    let savedEntryId = null;

    function snapshotsEqual(left, right) {
      if (typeof equals === 'function') return Boolean(equals(left, right));
      return JSON.stringify(left) === JSON.stringify(right);
    }

    function getEntries() {
      return entries.map((entry, index) => ({
        id: entry.id,
        label: entry.label,
        current: cursor === index + 1,
        index,
        saved: savedEntryId === entry.id,
      }));
    }

    // [DIY新增-历史初始状态时间线] 有过修改后保留初始快照入口，撤回到最初状态时也有明确高亮项。
    function getTimeline() {
      if (!entries.length && savedEntryId !== 'history:initial') return [];
      return [
        { id: 'history:initial', label: '初始状态', current: cursor === 0, index: -1, initial: true, saved: savedEntryId === 'history:initial' },
        ...getEntries(),
      ];
    }

    function getState() {
      return { entries: getEntries(), cursor, canUndo: cursor > 0, canRedo: cursor < entries.length, total: entries.length, savedEntryId };
    }

    // [DIY历史缓存-可达快照] 资源缓存只允许在历史明确截断后回收。
    // 返回初始快照与全部（含可重做）记录，供图片缓存按可达资源 ID 做一次安全清理。
    function getSnapshots() {
      return [cloneSnapshot(baseSnapshot), ...entries.map((entry) => cloneSnapshot(entry.snapshot))];
    }

    function record(label, snapshot = capture()) {
      const nextSnapshot = cloneSnapshot(snapshot);
      const currentSnapshot = cursor === 0 ? baseSnapshot : entries[cursor - 1].snapshot;
      if (snapshotsEqual(currentSnapshot, nextSnapshot)) return false;
      if (cursor < entries.length) {
        const discarded = entries.slice(cursor);
        if (discarded.some((entry) => entry.id === savedEntryId)) savedEntryId = null;
      }
      if (cursor < entries.length) entries = entries.slice(0, cursor);
      entries.push({ id: `history:${nextId++}`, label: String(label || '修改工程'), snapshot: nextSnapshot });
      cursor = entries.length;
      if (entries.length > limit) {
        const removed = entries.length - limit;
        baseSnapshot = entries[removed - 1].snapshot;
        if (entries.slice(0, removed).some((entry) => entry.id === savedEntryId)) savedEntryId = null;
        entries = entries.slice(removed);
        cursor = Math.max(0, cursor - removed);
      }
      return true;
    }

    // [DIY修复-历史指针原子恢复] 先成功应用指定快照，再移动游标；恢复失败时不改变当前高亮和重做分支。
    function restoreAt(nextCursor) {
      const safeCursor = Math.max(0, Math.min(entries.length, Math.trunc(nextCursor)));
      const snapshot = safeCursor === 0 ? baseSnapshot : entries[safeCursor - 1].snapshot;
      const restored = restore(cloneSnapshot(snapshot));
      if (restored === false) return false;
      cursor = safeCursor;
      return true;
    }

    function undo() {
      if (cursor <= 0) return false;
      return restoreAt(cursor - 1);
    }

    function redo() {
      if (cursor >= entries.length) return false;
      return restoreAt(cursor + 1);
    }

    function jumpTo(entryId) {
      if (String(entryId) === 'history:initial' && entries.length) {
        return restoreAt(0);
      }
      const index = entries.findIndex((entry) => entry.id === String(entryId));
      if (index < 0) return false;
      return restoreAt(index + 1);
    }

    // [DIY工程文件-保存点] 保存只是标记当前时间线位置，不创建快照、不移动游标，也不影响撤回重做。
    function markSaved() {
      savedEntryId = cursor === 0 ? 'history:initial' : entries[cursor - 1]?.id ?? null;
      return savedEntryId;
    }

    function reset({ markSaved: shouldMarkSaved = false } = {}) {
      baseSnapshot = cloneSnapshot(capture());
      entries = [];
      cursor = 0;
      savedEntryId = shouldMarkSaved ? 'history:initial' : null;
      return getState();
    }

    return Object.freeze({ record, undo, redo, jumpTo, reset, markSaved, getEntries, getTimeline, getState, getSnapshots });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createProjectHistory, createProjectHistoryEventController, resolveHistoryShortcut });
})();
