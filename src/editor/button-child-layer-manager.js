(() => {
  // 按钮子控件只属于按钮控件制作草稿；这里不定义或输出新的 Scenes/JSON 键。
  function createButtonChildLayerManager() {
    let draft = null;
    // 管理器刚打开时不预选任何图层；只有用户显式点击后才产生选中态。
    let selectedId = null;
    let nextId = 1;

    function getChildren() {
      return Array.isArray(draft?.children) ? draft.children : [];
    }

    function getBaseIndex() {
      const children = getChildren();
      const requested = Number(draft?.baseLayerIndex);
      return Number.isInteger(requested) ? Math.min(children.length, Math.max(0, requested)) : 0;
    }

    function getStack() {
      const stack = [...getChildren()];
      stack.splice(getBaseIndex(), 0, Object.freeze({ id: 'button-base', name: '主节点', type: '按钮', locked: true }));
      return stack;
    }

    function commitStack(stack) {
      const baseIndex = stack.findIndex((node) => node.id === 'button-base');
      if (baseIndex < 0 || !draft) return false;
      draft.baseLayerIndex = baseIndex;
      draft.children = stack.filter((node) => node.id !== 'button-base');
      return true;
    }

    function reset(nextDraft) {
      draft = nextDraft ?? null;
      const children = getChildren();
      const highestId = children.reduce((highest, child) => {
        const numericId = Number(String(child.id ?? '').replace(/^button-child:/, ''));
        return Number.isFinite(numericId) ? Math.max(highest, numericId) : highest;
      }, 0);
      nextId = highestId + 1;
      selectedId = null;
    }

    function list() {
      return getStack().map((node) => Object.freeze({ ...node, locked: node.id === 'button-base' }));
    }

    function getSelected() {
      return list().find((node) => node.id === selectedId) ?? null;
    }

    function select(id) {
      if (list().some((node) => node.id === id)) selectedId = id;
      return getSelected();
    }

    function clearSelection() {
      selectedId = null;
    }

    function add(type) {
      if (!draft) return null;
      const label = type === 'text' ? '文字' : '贴图';
      const children = getChildren();
      const count = children.filter((child) => child.type === label).length + 1;
      const child = Object.freeze({
        id: `button-child:${nextId++}`,
        type: label,
        name: `${label}子控件 ${String(count).padStart(2, '0')}`,
        image: null,
        disabledOnly: false,
        x: 0,
        y: 0,
        // 与 Intro image 的 Scale 参数一致：1 为原始大小，不保存像素宽高。
        scaleX: 1,
        scaleY: 1,
      });
      draft.children = [...children, child];
      selectedId = child.id;
      return child;
    }

    function moveSelected(direction) {
      if (!draft) return false;
      const stack = getStack();
      const index = stack.findIndex((node) => node.id === selectedId);
      const targetIndex = index + direction;
      if (index < 0 || targetIndex < 0 || targetIndex >= stack.length) return false;
      [stack[index], stack[targetIndex]] = [stack[targetIndex], stack[index]];
      return commitStack(stack);
    }

    function removeSelected() {
      if (!draft || !selectedId || selectedId === 'button-base') return false;
      const children = getChildren();
      const index = children.findIndex((child) => child.id === selectedId);
      if (index < 0) return false;
      releaseDraftImage(children[index].image);
      draft.children = children.filter((child) => child.id !== selectedId);
      selectedId = 'button-base';
      return true;
    }

    function updateChild(childId, patch) {
      if (!draft || childId === 'button-base') return null;
      const children = getChildren();
      const index = children.findIndex((child) => child.id === childId);
      if (index < 0) return null;
      const nextChild = Object.freeze({ ...children[index], ...patch });
      draft.children = children.map((child, childIndex) => childIndex === index ? nextChild : child);
      return nextChild;
    }

    function releaseDraftImage(image) {
      if (image?.ownsObjectUrl && image.objectUrl) URL.revokeObjectURL(image.objectUrl);
    }

    function setImage(childId, source) {
      if (!source?.objectUrl || !source?.name) return null;
      const previous = getChildren().find((child) => child.id === childId)?.image;
      if (previous?.objectUrl !== source.objectUrl) releaseDraftImage(previous);
      const image = Object.freeze({
        resourceId: String(source.id ?? source.name),
        name: String(source.name),
        source: String(source.source ?? 'unknown'),
        objectUrl: source.objectUrl,
        ownsObjectUrl: Boolean(source.ownsObjectUrl),
      });
      return updateChild(childId, { image });
    }

    function clearImage(childId) {
      releaseDraftImage(getChildren().find((child) => child.id === childId)?.image);
      return updateChild(childId, { image: null });
    }

    function setDisabledOnly(childId, disabledOnly) {
      return updateChild(childId, { disabledOnly: Boolean(disabledOnly) });
    }

    function setGeometry(childId, geometry) {
      const normalize = (value, fallback) => Number.isFinite(Number(value)) ? Math.round(Number(value)) : fallback;
      const normalizeScale = (value, fallback) => Number.isFinite(Number(value)) ? Math.round(Number(value) * 100) / 100 : fallback;
      const child = getChildren().find((candidate) => candidate.id === childId);
      if (!child) return null;
      return updateChild(childId, {
        x: normalize(geometry.x, child.x ?? 0),
        y: normalize(geometry.y, child.y ?? 0),
        scaleX: Math.max(.01, normalizeScale(geometry.scaleX, child.scaleX ?? 1)),
        scaleY: Math.max(.01, normalizeScale(geometry.scaleY, child.scaleY ?? 1)),
      });
    }

    // 管理器从前到后显示图层，内部 children 则从底到顶保存。
    function moveToVisualPosition(childId, targetId, beforeTarget) {
      if (!draft || childId === targetId) return false;
      const moving = getStack().find((node) => node.id === childId);
      if (!moving) return false;
      // 列表由上至下展示，存储栈则由下至上保存，故视觉“前”对应数组的后一位。
      const stack = getStack().filter((node) => node.id !== childId);
      const targetIndex = stack.findIndex((node) => node.id === targetId);
      if (targetIndex < 0) return false;
      const index = beforeTarget ? targetIndex + 1 : targetIndex;
      stack.splice(index, 0, moving);
      selectedId = childId;
      return commitStack(stack);
    }

    return Object.freeze({ reset, list, getSelected, select, clearSelection, add, moveSelected, moveToVisualPosition, removeSelected, setImage, clearImage, setDisabledOnly, setGeometry });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createButtonChildLayerManager });
})();
