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

    function createDraft(component = null) {
      return {
        images: {
          default: copyImageForDraft(component?.images?.default),
          hover: copyImageForDraft(component?.images?.hover),
          pressed: copyImageForDraft(component?.images?.pressed),
          disabled: copyImageForDraft(component?.images?.disabled),
        },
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

    function addDraft(draft, name) {
      if (!draft?.images?.default) return null;
      const images = Object.freeze({ ...draft.images });
      const component = Object.freeze({
        id: `button:${nextId++}`,
        name: String(name || '').trim() || `按钮控件 ${nextId - 1}`,
        type: '按钮控件',
        images,
        createdAt: Date.now(),
      });
      components.push(component);
      return component;
    }

    function updateDraft(componentId, draft, name) {
      if (!draft?.images?.default) return null;
      const index = components.findIndex((component) => component.id === componentId);
      if (index === -1) return null;
      const existing = components[index];
      const images = {};
      for (const state of BUTTON_IMAGE_STATES) {
        const oldImage = existing.images[state];
        const draftImage = draft.images[state];
        images[state] = draftImage?.objectUrl === oldImage?.objectUrl ? oldImage : draftImage;
        if (oldImage && oldImage !== images[state]) releaseImage(oldImage);
      }
      const component = Object.freeze({
        ...existing,
        name: String(name || '').trim() || existing.name,
        images: Object.freeze(images),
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
      return component;
    }

    function revokeAll() {
      for (const component of components) {
        for (const state of BUTTON_IMAGE_STATES) {
          const image = component.images[state];
          releaseImage(image);
        }
      }
    }

    return Object.freeze({ createDraft, setDraftImage, clearDraftImage, addDraft, updateDraft, discardDraft, list, get, remove, revokeAll });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createButtonComponentLibrary });
})();
