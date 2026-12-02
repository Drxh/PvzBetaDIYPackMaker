(() => {
  // 按钮子控件只属于按钮控件制作草稿；这里不定义或输出新的 Scenes/JSON 键。
  function createButtonChildLayerManager() {
    let draft = null;
    // 管理器刚打开时不预选任何图层；只有用户显式点击后才产生选中态。
    let selectedId = null;
    let nextId = 1;

    function createDefaultTextStyle() {
      return Object.freeze({
        family: 'Microsoft YaHei',
        fontResourceId: null,
        size: 36,
        weight: '700',
        italic: false,
        align: 'center',
        verticalAlign: 'center',
        color: '#ffffff',
        strokeEnabled: false,
        strokeColor: '#111827',
        strokeWidth: 2,
        shadowEnabled: false,
        shadowColor: '#000000',
        shadowX: 2,
        shadowY: 2,
        shadowBlur: 0,
      });
    }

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
      const isText = type === 'text';
      // 新文字默认覆盖按钮自身的逻辑设计矩形。否则固定的 180×64 会让
      // 窄按钮里的居中文字跑到贴图右侧；没有可用主尺寸时才保留兼容回退。
      const baseWidth = Number(draft.baseWidth);
      const baseHeight = Number(draft.baseHeight);
      const textWidth = Number.isFinite(baseWidth) && baseWidth > 0 ? Math.round(baseWidth) : 180;
      const textHeight = Number.isFinite(baseHeight) && baseHeight > 0 ? Math.round(baseHeight) : 64;
      const child = Object.freeze({
        id: `button-child:${nextId++}`,
        type: label,
        name: `${label}子控件 ${String(count).padStart(2, '0')}`,
        image: null,
        text: isText ? '示例文字' : '',
        style: isText ? createDefaultTextStyle() : null,
        disabledOnly: false,
        x: 0,
        y: 0,
        // 文字子控件使用独立的显示矩形；它不是缩放后的图片尺寸。
        width: isText ? textWidth : null,
        height: isText ? textHeight : null,
        // 新增文字优先覆盖主按钮；用户一旦自行拖动或修改矩形，就切换为自定义布局。
        fitToButton: isText,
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
      // 子控件在草稿阶段只是对资源库或当前按钮资源的引用。不能在这里
      // 回收 URL：同一资源可被别的子控件、按钮状态或画布实例复用。
      // 真正独占的临时 URL 由按钮控件库在整套控件被替换/删除时统一释放。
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
      // 见 removeSelected。此处保留为兼容旧调用，不在子控件编辑阶段回收资源。
      void image;
    }

    function setImage(childId, source) {
      if (!source?.objectUrl || !source?.name) return null;
      const image = Object.freeze({
        resourceId: String(source.id ?? source.name),
        name: String(source.name),
        source: String(source.source ?? 'unknown'),
        // 与按钮状态贴图保持一致：原生资源需保留稳定地址，导出时不允许被烘焙为本地 PNG。
        address: source.address ? String(source.address) : null,
        resourceGroup: source.resourceGroup ? String(source.resourceGroup) : null,
        objectUrl: source.objectUrl,
        ownsObjectUrl: Boolean(source.ownsObjectUrl),
      });
      return updateChild(childId, { image });
    }

    function clearImage(childId) {
      return updateChild(childId, { image: null });
    }

    function setDisabledOnly(childId, disabledOnly) {
      return updateChild(childId, { disabledOnly: Boolean(disabledOnly) });
    }

    // 文字样式属于按钮内部图层；每次更新均生成新对象，避免影响左侧控件模板。
    function setTextDefinition(childId, definition) {
      const child = getChildren().find((candidate) => candidate.id === childId && candidate.type === '文字');
      if (!child) return null;
      const style = Object.freeze({ ...createDefaultTextStyle(), ...(child.style ?? {}), ...(definition?.style ?? {}) });
      return updateChild(childId, {
        name: String(definition?.name ?? child.name).trim() || child.name,
        text: String(definition?.text ?? child.text ?? ''),
        style,
      });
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
        /* [DIY停用-只允许形状子图层写宽高] 普通图片也需要直接修改逻辑宽高；旧版判断保存于此以便回退。
        width: child.type === '文字'
          ? Math.max(20, normalize(geometry.width, child.width ?? 180))
          : (child.image?.source === 'shapes' && geometry.width !== undefined
            ? Math.max(1, normalize(geometry.width, child.width ?? 1))
            : child.width ?? null),
        height: child.type === '文字'
          ? Math.max(20, normalize(geometry.height, child.height ?? 64))
          : (child.image?.source === 'shapes' && geometry.height !== undefined
            ? Math.max(1, normalize(geometry.height, child.height ?? 1))
            : child.height ?? null),
        */
        // [DIY修正-按钮子贴图宽高持久化] 文字仍是布局矩形，任何图片子图层在改动时都写入真实像素宽高。
        width: child.type === '文字'
          ? Math.max(20, normalize(geometry.width, child.width ?? 180))
          : (geometry.width !== undefined ? Math.max(1, normalize(geometry.width, child.width ?? 1)) : child.width ?? null),
        height: child.type === '文字'
          ? Math.max(20, normalize(geometry.height, child.height ?? 64))
          : (geometry.height !== undefined ? Math.max(1, normalize(geometry.height, child.height ?? 1)) : child.height ?? null),
        // 只有用户实际改变文字矩形时才退出“覆盖主按钮”默认布局。
        fitToButton: child.type === '文字'
          && (geometry.x !== undefined || geometry.y !== undefined || geometry.width !== undefined || geometry.height !== undefined)
          ? false
          : child.fitToButton,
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

    return Object.freeze({ reset, list, getSelected, select, clearSelection, add, moveSelected, moveToVisualPosition, removeSelected, setImage, clearImage, setDisabledOnly, setTextDefinition, setGeometry });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createButtonChildLayerManager });
})();
