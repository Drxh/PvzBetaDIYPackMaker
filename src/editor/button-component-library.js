(() => {
  // [DIY新增-按钮控件库] 定义四种按钮状态，并集中管理当前编辑会话内的控件与图片对象 URL。
  const BUTTON_IMAGE_STATES = Object.freeze(['default', 'hover', 'pressed', 'disabled']);

  // [DIY新增-按钮控件库] 控件只作为左侧资源，不在此模块创建 Scene 节点或生成 JSON。
  function createButtonComponentLibrary() {
    const components = [];
    let nextId = 1;

    function copyImageForDraft(image) {
      return image ? { ...image, ownsObjectUrl: false } : null;
    }

    // 状态文字是按钮自身的独立定义，不关联左侧“文字控件”资源。
    function copyTextForDraft(text) {
      return text ? Object.freeze({ ...text, style: text.style ? Object.freeze({ ...text.style }) : Object.freeze({}) }) : null;
    }

    function copyChildrenForDraft(component) {
      return (component?.children ?? []).map((child) => Object.freeze({
        ...child,
        image: child.image ? Object.freeze({ ...child.image, ownsObjectUrl: false }) : null,
        style: child.style ? Object.freeze({ ...child.style }) : null,
      }));
    }

    function releaseChildren(children, retainedObjectUrls = new Set()) {
      for (const child of children ?? []) {
        const image = child?.image;
        if (image?.ownsObjectUrl && image.objectUrl && !retainedObjectUrls.has(image.objectUrl)) {
          retainedObjectUrls.add(image.objectUrl);
          releaseImage(image);
        }
      }
    }

    function materializeChildren(existingChildren, draftChildren) {
      const oldChildren = existingChildren ?? [];
      const nextChildren = (draftChildren ?? []).map((child) => {
        const oldChild = oldChildren.find((candidate) => candidate.id === child.id);
        // 新建按钮时 oldChild 不存在；文字子控件也允许没有 image。
        // 只有确实存在同一张旧贴图时才复用，不能因 undefined === undefined 误读 oldChild.image。
        const reuseOldImage = Boolean(oldChild?.image?.objectUrl)
          && oldChild.image.objectUrl === child.image?.objectUrl;
        const image = reuseOldImage ? oldChild.image : child.image;
        return Object.freeze({ ...child, image: image ? Object.freeze({ ...image }) : null, style: child.style ? Object.freeze({ ...child.style }) : null });
      });
      const retainedObjectUrls = new Set(nextChildren.map((child) => child.image?.objectUrl).filter(Boolean));
      releaseChildren(oldChildren, retainedObjectUrls);
      return Object.freeze(nextChildren);
    }

    function createDraft(component = null) {
      return {
        images: {
          default: copyImageForDraft(component?.images?.default),
          hover: copyImageForDraft(component?.images?.hover),
          pressed: copyImageForDraft(component?.images?.pressed),
          disabled: copyImageForDraft(component?.images?.disabled),
        },
        texts: {
          default: copyTextForDraft(component?.texts?.default),
          hover: copyTextForDraft(component?.texts?.hover),
          pressed: copyTextForDraft(component?.texts?.pressed),
          disabled: copyTextForDraft(component?.texts?.disabled),
        },
        // 子控件是按钮资源内部图层草稿，不会在这里增加或重解释 Scenes JSON 结构。
        children: copyChildrenForDraft(component),
        // 主节点可置于子控件之间；未设置的旧控件按最底层处理。
        baseLayerIndex: Number.isInteger(component?.baseLayerIndex) ? component.baseLayerIndex : 0,
        // 只保存逻辑设计尺寸，预览缩放不进入资源数据。
        baseWidth: component?.baseWidth ?? null,
        baseHeight: component?.baseHeight ?? null,
      };
    }

    function releaseImage(image) {
      if (image?.ownsObjectUrl && image.objectUrl) URL.revokeObjectURL(image.objectUrl);
    }

    // 贴图必须来自制作器已加载的资源项，而不是浏览器外部文件选择框。
    function setDraftImage(draft, state, source) {
      if (!draft || !BUTTON_IMAGE_STATES.includes(state) || !source?.objectUrl || !source?.name) return null;

      releaseImage(draft.images[state]);
      const image = Object.freeze({
        resourceId: String(source.id ?? source.name),
        name: String(source.name),
        source: String(source.source ?? 'unknown'),
        // 原生 DDImage 的逻辑名可能在旧工程中无法直接供运行时使用；同时保留地址，
        // 让资源包导出始终能直接引用游戏内贴图而不是误生成 PNG。
        address: source.address ? String(source.address) : null,
        resourceGroup: source.resourceGroup ? String(source.resourceGroup) : null,
        objectUrl: source.objectUrl,
        ownsObjectUrl: Boolean(source.ownsObjectUrl),
      });
      draft.images[state] = image;
      return image;
    }

    function clearDraftImage(draft, state) {
      if (!draft || !BUTTON_IMAGE_STATES.includes(state)) return false;
      releaseImage(draft.images[state]);
      draft.images[state] = null;
      return true;
    }

    function setDraftText(draft, state, source) {
      if (!draft || !BUTTON_IMAGE_STATES.includes(state) || !source) return null;
      const text = Object.freeze({
        name: String(source.name ?? '按钮文字'),
        text: String(source.text ?? ''),
        style: Object.freeze({ ...(source.style ?? {}) }),
      });
      draft.texts[state] = text;
      return text;
    }

    function clearDraftText(draft, state) {
      if (!draft || !BUTTON_IMAGE_STATES.includes(state)) return false;
      draft.texts[state] = null;
      return true;
    }

    function addDraft(draft, name) {
      if (!draft?.images?.default && !draft?.texts?.default) return null;
      const images = Object.freeze({ ...draft.images });
      const texts = Object.freeze({ ...draft.texts });
      const component = Object.freeze({
        id: `button:${nextId++}`,
        name: String(name || '').trim() || `按钮控件 ${nextId - 1}`,
        type: '按钮控件',
        images,
        texts,
        children: materializeChildren([], draft.children),
        baseWidth: draft.baseWidth ?? null,
        baseHeight: draft.baseHeight ?? null,
        baseLayerIndex: Number.isInteger(draft.baseLayerIndex) ? draft.baseLayerIndex : 0,
        createdAt: Date.now(),
      });
      components.push(component);
      return component;
    }

    function updateDraft(componentId, draft, name) {
      if (!draft?.images?.default && !draft?.texts?.default) return null;
      const index = components.findIndex((component) => component.id === componentId);
      if (index === -1) return null;
      const existing = components[index];
      const images = {};
      const texts = {};
      for (const state of BUTTON_IMAGE_STATES) {
        const oldImage = existing.images[state];
        const draftImage = draft.images[state];
        images[state] = draftImage?.objectUrl === oldImage?.objectUrl ? oldImage : draftImage;
        if (oldImage && oldImage !== images[state]) releaseImage(oldImage);
        texts[state] = draft.texts?.[state] ?? null;
      }
      const component = Object.freeze({
        ...existing,
        name: String(name || '').trim() || existing.name,
        images: Object.freeze(images),
        texts: Object.freeze(texts),
        children: materializeChildren(existing.children, draft.children),
        baseWidth: draft.baseWidth ?? null,
        baseHeight: draft.baseHeight ?? null,
        baseLayerIndex: Number.isInteger(draft.baseLayerIndex) ? draft.baseLayerIndex : 0,
        updatedAt: Date.now(),
      });
      components[index] = component;
      return component;
    }

    function discardDraft(draft) {
      if (!draft?.images) return;
      for (const state of BUTTON_IMAGE_STATES) {
        const image = draft.images[state];
        releaseImage(image);
        draft.images[state] = null;
      }
      releaseChildren(draft.children);
      draft.children = [];
      for (const state of BUTTON_IMAGE_STATES) draft.texts[state] = null;
    }

    function list() {
      return [...components];
    }

    // 按钮节点只保存控件 ID；绘制与属性面板通过此接口取得四种状态贴图。
    function get(componentId) {
      return components.find((component) => component.id === componentId) ?? null;
    }

    function remove(componentId) {
      const index = components.findIndex((component) => component.id === componentId);
      if (index === -1) return null;
      const [component] = components.splice(index, 1);
      const releasedUrls = new Set();
      for (const state of BUTTON_IMAGE_STATES) {
        const image = component.images[state];
        if (image?.ownsObjectUrl && !releasedUrls.has(image.objectUrl)) {
          releasedUrls.add(image.objectUrl);
          releaseImage(image);
        }
      }
      releaseChildren(component.children);
      return component;
    }

    // [DIY新增-本地贴图引用刷新] 形状与自定义贴图都只保存稳定资源 ID；历史恢复或形状编辑
    // 后按 ID 原位换成当前 URL，避免按钮预览与画布按钮出现失效图片。
    function refreshResourceReference(resourceId, source) {
      if (!source?.objectUrl) return 0;
      let updatedCount = 0;
      components.forEach((component, index) => {
        const images = {};
        let changed = false;
        for (const state of BUTTON_IMAGE_STATES) {
          const image = component.images[state];
          if (['shapes', 'custom'].includes(image?.source) && String(image.resourceId) === String(resourceId)) {
            images[state] = Object.freeze({ ...image, name: source.name, objectUrl: source.objectUrl, ownsObjectUrl: false });
            changed = true;
            updatedCount += 1;
          } else {
            images[state] = image;
          }
        }
        const children = component.children.map((child) => {
          const image = child.image;
          if (!['shapes', 'custom'].includes(image?.source) || String(image.resourceId) !== String(resourceId)) return child;
          changed = true;
          updatedCount += 1;
          return Object.freeze({ ...child, image: Object.freeze({ ...image, name: source.name, objectUrl: source.objectUrl, ownsObjectUrl: false }) });
        });
        if (changed) components[index] = Object.freeze({ ...component, images: Object.freeze(images), children: Object.freeze(children), updatedAt: Date.now() });
      });
      return updatedCount;
    }

    // [DIY资源删除防护] 按钮仍使用形状或自定义贴图时不能删除，否则四状态或子贴图会留下失效 URL。
    function countResourceReferences(resourceId) {
      return components.reduce((count, component) => {
        const stateCount = BUTTON_IMAGE_STATES.filter((state) => (
          ['shapes', 'custom'].includes(component.images[state]?.source) && String(component.images[state].resourceId) === String(resourceId)
        )).length;
        const childCount = component.children.filter((child) => (
          ['shapes', 'custom'].includes(child.image?.source) && String(child.image.resourceId) === String(resourceId)
        )).length;
        return count + stateCount + childCount;
      }, 0);
    }

    function revokeAll() {
      for (const component of components) {
        for (const state of BUTTON_IMAGE_STATES) {
          const image = component.images[state];
          releaseImage(image);
        }
        releaseChildren(component.children);
      }
    }

    // [DIY新增-工程历史按钮控件快照] 保留控件配置与已有对象 URL 引用，不回收历史快照仍引用的贴图。
    function getSnapshot() { return { components: structuredClone(components), nextId }; }

    // [DIY新增-工程历史按钮控件恢复] 恢复已确认的按钮模板参数；不触碰编辑中的临时草稿。
    function restoreSnapshot(snapshot) {
      if (!snapshot || !Array.isArray(snapshot.components)) return false;
      components.splice(0, components.length, ...structuredClone(snapshot.components));
      nextId = Math.max(1, Number(snapshot.nextId) || 1);
      return true;
    }

    return Object.freeze({ createDraft, setDraftImage, clearDraftImage, setDraftText, clearDraftText, addDraft, updateDraft, discardDraft, list, get, remove, refreshResourceReference, countResourceReferences, revokeAll, getSnapshot, restoreSnapshot });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createButtonComponentLibrary });
})();
