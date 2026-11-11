const {
  ddImageCatalog,
  findDDImage,
  listImageResources,
  loadBoundResources,
  loadPreviewForDDImage,
  loadPreviewForResource,
  loadSavedResourceBinding,
  saveResourceBinding,
  createCustomAssetLibrary,
  createButtonComponentLibrary,
  createSceneState,
  createCanvasPreferences,
  createControlAlignmentSnapper,
  matchesPinyinResourceSearch,
  testDllScene,
} = window.PvzBetaDIYMaker;

const elements = {
  // [DIY新增-按钮编辑弹窗] 获取按钮编辑器弹窗；后续编辑项统一挂载在该容器中。
  buttonEditorDialog: document.querySelector('#buttonEditorDialog'),
  // [DIY新增-按钮控件制作器] 获取系统文件选择器、控件名称、创建按钮和提示区。
  buttonResourcePickerDialog: document.querySelector('#buttonResourcePickerDialog'),
  buttonResourcePickerState: document.querySelector('#buttonResourcePickerState'),
  buttonResourcePickerSearch: document.querySelector('#buttonResourcePickerSearch'),
  buttonResourcePickerList: document.querySelector('#buttonResourcePickerList'),
  buttonEditorTitle: document.querySelector('#buttonEditorTitle'),
  buttonComponentName: document.querySelector('#buttonComponentName'),
  buttonComponentMessage: document.querySelector('#buttonComponentMessage'),
  createButtonComponent: document.querySelector('#createButtonComponent'),
  assetSearch: document.querySelector('#assetSearch'),
  assetList: document.querySelector('#assetList'),
  workspace: document.querySelector('.workspace'),
  canvasToolbar: document.querySelector('.canvas-toolbar'),
  gridMenu: document.querySelector('#gridMenu'),
  snapMenu: document.querySelector('#snapMenu'),
  gridSelect: document.querySelector('#gridSelect'),
  gridOpacity: document.querySelector('#gridOpacity'),
  gridOpacityValue: document.querySelector('#gridOpacityValue'),
  gridInFront: document.querySelector('#gridInFront'),
  snapGridEnabled: document.querySelector('#snapGridEnabled'),
  snapControlsEnabled: document.querySelector('#snapControlsEnabled'),
  assetSectionTitle: document.querySelector('#assetSectionTitle'),
  layerList: document.querySelector('#layerList'),
  sceneCards: document.querySelector('#sceneCards'),
  sceneFrame: document.querySelector('.scene-frame'),
  alignmentGuides: document.querySelector('#alignmentGuides'),
  alignmentGuideX: document.querySelector('#alignmentGuideX'),
  alignmentGuideY: document.querySelector('#alignmentGuideY'),
  selectedName: document.querySelector('#selectedName'),
  selectedType: document.querySelector('#selectedType'),
  nodeName: document.querySelector('#nodeName'),
  positionX: document.querySelector('#positionX'),
  positionY: document.querySelector('#positionY'),
  nodeWidth: document.querySelector('#nodeWidth'),
  nodeHeight: document.querySelector('#nodeHeight'),
  drawOrder: document.querySelector('#drawOrder'),
  actionValue: document.querySelector('#actionValue'),
  buttonNodeProperties: document.querySelector('#buttonNodeProperties'),
  buttonComponentReference: document.querySelector('#buttonComponentReference'),
  buttonNodeDisabled: document.querySelector('#buttonNodeDisabled'),
  buttonLiveCanvas: document.querySelector('#buttonLiveCanvas'),
  buttonLiveControl: document.querySelector('#buttonLiveControl'),
  buttonPreviewDisabled: document.querySelector('#buttonPreviewDisabled'),
  buttonDeleteDialog: document.querySelector('#buttonDeleteDialog'),
  buttonDeleteMessage: document.querySelector('#buttonDeleteMessage'),
  ddImageName: document.querySelector('#ddImageName'),
  ddImagePreview: document.querySelector('#ddImagePreview'),
  ddImageInfo: document.querySelector('#ddImageInfo'),
  resourceStatus: document.querySelector('#resourceStatus'),
  resourceStatusDot: document.querySelector('#resourceStatusDot'),
  resourceBinding: document.querySelector('#resourceBinding'),
  resourceBindingDetail: document.querySelector('#resourceBindingDetail'),
  recheckResources: document.querySelector('#recheckResources'),
  statusCoordinate: document.querySelector('#statusCoordinate'),
  themeSwitch: document.querySelector('#themeSwitch'),
  resourceDialog: document.querySelector('#resourceDialog'),
  resourceDialogMessage: document.querySelector('#resourceDialogMessage'),
  selectedXmlFile: document.querySelector('#selectedXmlFile'),
  selectedImagesDirectory: document.querySelector('#selectedImagesDirectory'),
  chooseXml: document.querySelector('#chooseXml'),
  chooseImagesDirectory: document.querySelector('#chooseImagesDirectory'),
  reloadBoundResources: document.querySelector('#reloadBoundResources'),
  muteResourceWarning: document.querySelector('#muteResourceWarning'),
  xmlFileInput: document.querySelector('#xmlFileInput'),
  imagesDirectoryInput: document.querySelector('#imagesDirectoryInput'),
  customImageInput: document.querySelector('#customImageInput'),
};

const sceneState = createSceneState(testDllScene);
const canvasPreferences = createCanvasPreferences();
const controlAlignmentSnapper = createControlAlignmentSnapper();
const customAssetLibrary = createCustomAssetLibrary();
// [DIY新增-按钮控件制作器] 按钮控件暂存在独立资源库中；后续接入拖拽画布时再扩展，不混入 Scene 节点。
const buttonComponentLibrary = createButtonComponentLibrary();
let activeButtonDraft = null;
let activeButtonPickerState = null;
let activeButtonPickerTab = 'native';
let buttonPickerRenderVersion = 0;
const buttonPickerObjectUrls = new Set();
let buttonPreviewInteraction = 'default';
let editingButtonComponentId = null;
let pendingButtonDeleteId = null;
const buttonImageStates = Object.freeze(['default', 'hover', 'pressed', 'disabled']);
let boundResources = null;
let activeNodeId = sceneState.nodes[0]?.id ?? null;
let previewObjectUrl = null;
const sceneImageUrls = new Set();
const warningMuteKey = 'pvz-diy-pack-maker:mute-resource-warning';
let pendingBinding = { resourcesXmlHandle: null, imagesDirectoryHandle: null, resourcesXmlFile: null, imagesFiles: null, imagesDirectoryName: null };
let resourceViewMode = 'list';
let resourceDrag = null;
let canvasMove = null;
let activeResourceFolder = 'root';
let canvasClipboard = null;
let assetSearchQuery = '';

function getNode(nodeId) {
  return sceneState.getNode(nodeId);
}

const resourceFolderPaths = Object.freeze({
  root: Object.freeze([{ id: 'root', label: '资源' }]),
  images: Object.freeze([{ id: 'root', label: '资源' }, { id: 'images', label: '贴图' }]),
  native: Object.freeze([{ id: 'root', label: '资源' }, { id: 'images', label: '贴图' }, { id: 'native', label: '原生贴图' }]),
  custom: Object.freeze([{ id: 'root', label: '资源' }, { id: 'images', label: '贴图' }, { id: 'custom', label: '自定义贴图' }]),
  button: Object.freeze([{ id: 'root', label: '资源' }, { id: 'button', label: '按钮' }]),
  text: Object.freeze([{ id: 'root', label: '资源' }, { id: 'text', label: '文字' }]),
});

function renderAssetTitle(folder) {
  const path = resourceFolderPaths[folder] ?? resourceFolderPaths.root;
  const crumbs = path.map((part, index) => {
    const isCurrent = index === path.length - 1;
    const label = isCurrent
      ? `<strong>${part.label}</strong>`
      : `<button type="button" data-resource-folder="${part.id}">${part.label}</button>`;
    return `${index === 0 ? '' : '<span aria-hidden="true">/</span>'}${label}`;
  }).join('');
  const showViewActions = folder === 'native' || folder === 'custom';
  const actions = showViewActions
    ? '<span class="asset-view-actions"><button type="button" data-resource-view="list" aria-label="列表查看">☷</button><button type="button" data-resource-view="icons" aria-label="图标查看">▦</button></span>'
    : '';
  elements.assetSectionTitle.innerHTML = `<span class="resource-path">${crumbs}</span>${actions}`;
  elements.assetSectionTitle.querySelector(`[data-resource-view="${resourceViewMode}"]`)?.classList.add('active');
}

function setResourceBindingVisibility(visible) {
  elements.resourceBinding.hidden = !visible;
}

function matchesAssetSearch(...values) {
  return matchesPinyinResourceSearch(assetSearchQuery, ...values);
}

function clearAssetSearch() {
  assetSearchQuery = '';
  elements.assetSearch.value = '';
}

function renderAssetSearchTitle() {
  elements.assetSectionTitle.replaceChildren();
  const path = document.createElement('span');
  path.className = 'resource-path';
  const name = document.createElement('strong');
  name.textContent = '搜索结果';
  const detail = document.createElement('small');
  detail.textContent = `“${assetSearchQuery}”`;
  path.append(name, document.createTextNode(' / '), detail);
  elements.assetSectionTitle.append(path);
}

function appendNativeResourceItem(container, resource) {
  const item = document.createElement('button');
  item.className = 'asset-item resource-image-item';
  item.type = 'button';
  item.draggable = false;
  item.dataset.resourceId = resource.id;
  const catalogEntry = ddImageCatalog.find((entry) => entry.name === resource.id);
  item.innerHTML = `<span class="asset-thumb resource-thumb"></span><span><b>${resource.id.replace(/^IMAGE_/, '')}</b><small>${catalogEntry?.address ?? resource.id}</small></span><em>⋮⋮</em>`;
  container.append(item);
  void renderResourceThumbnail(resource, catalogEntry, item);
}

function appendCustomResourceItem(container, asset) {
  const item = document.createElement('button');
  item.className = 'asset-item resource-image-item';
  item.type = 'button';
  item.draggable = false;
  item.dataset.resourceId = asset.id;
  item.innerHTML = `<span class="asset-thumb resource-thumb"><img src="${asset.objectUrl}" alt="" /></span><span><b>${asset.name}</b><small>自定义贴图</small></span><em>⋮⋮</em>`;
  container.append(item);
}

function createButtonResourceItem(component) {
  const item = document.createElement('div');
  item.className = 'button-resource-item';
  item.dataset.buttonComponentId = component.id;
  item.tabIndex = 0;
  item.setAttribute('aria-label', `${component.name}，按钮控件资源`);

  const main = document.createElement('div');
  main.className = 'button-resource-main';
  const defaultThumb = document.createElement('span');
  defaultThumb.className = 'button-resource-default-thumb';
  const defaultImage = document.createElement('img');
  defaultImage.src = component.images.default.objectUrl;
  defaultImage.alt = '';
  defaultThumb.append(defaultImage);

  const description = document.createElement('span');
  description.className = 'button-resource-description';
  const title = document.createElement('b');
  title.textContent = component.name;
  const subtitle = document.createElement('small');
  subtitle.textContent = '按钮控件 · 四状态贴图';
  description.append(title, subtitle);
  const actions = document.createElement('span');
  actions.className = 'button-resource-actions';
  const edit = document.createElement('button');
  edit.type = 'button';
  edit.dataset.editButtonComponent = component.id;
  edit.textContent = '编辑';
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'is-delete';
  remove.dataset.deleteButtonComponent = component.id;
  remove.textContent = '删除';
  actions.append(edit, remove);
  main.append(defaultThumb, description, actions);
  item.append(main);
  return item;
}

function renderAssetSearchResults() {
  setResourceBindingVisibility(false);
  renderAssetSearchTitle();
  elements.assetList.replaceChildren();
  elements.assetList.classList.remove('icon-view');
  let count = 0;

  if (boundResources) {
    listImageResources(boundResources.manifest)
      .filter((resource) => {
        const catalogEntry = ddImageCatalog.find((entry) => entry.name === resource.id);
        return matchesAssetSearch(resource.id, catalogEntry?.address, catalogEntry?.name);
      })
      .forEach((resource) => {
        appendNativeResourceItem(elements.assetList, resource);
        count += 1;
      });
  }

  customAssetLibrary.assets
    .filter((asset) => matchesAssetSearch(asset.name, asset.id, '自定义贴图'))
    .forEach((asset) => {
      appendCustomResourceItem(elements.assetList, asset);
      count += 1;
    });

  buttonComponentLibrary.list()
    .filter((component) => matchesAssetSearch(component.name, '按钮控件'))
    .forEach((component) => {
      elements.assetList.append(createButtonResourceItem(component));
      count += 1;
    });

  if (!count) {
    const empty = document.createElement('div');
    empty.className = 'button-resource-empty';
    empty.textContent = '没有匹配的资源';
    elements.assetList.append(empty);
  }
}

function renderNativeImageFolder() {
  activeResourceFolder = 'native';
  setResourceBindingVisibility(false);
  if (!boundResources) {
    renderImageFolder();
    return;
  }

  renderAssetTitle('native');
  const resources = listImageResources(boundResources.manifest);
  elements.assetList.innerHTML = '';
  elements.assetList.classList.toggle('icon-view', resourceViewMode === 'icons');
  resources.forEach((resource) => appendNativeResourceItem(elements.assetList, resource));
}

async function renderResourceThumbnail(resource, catalogEntry, item) {
  const thumbnail = item.querySelector('.resource-thumb');
  const detail = item.querySelector('small');
  try {
    const preview = await loadPreviewForResource(resource, boundResources.binding);
    if (!preview) {
      detail.textContent = `${catalogEntry?.address ?? resource.id} · 未找到文件`;
      item.classList.add('is-missing');
      return;
    }

    sceneImageUrls.add(preview.objectUrl);
    const image = new Image();
    image.src = preview.objectUrl;
    image.alt = resource.id;
    thumbnail.replaceChildren(image);
    detail.textContent = `${catalogEntry?.address ?? resource.id} · ${preview.fileName}`;
  } catch {
    detail.textContent = `${catalogEntry?.address ?? resource.id} · 未找到文件`;
    item.classList.add('is-missing');
  }
}

function renderCustomImageFolder() {
  activeResourceFolder = 'custom';
  setResourceBindingVisibility(false);
  renderAssetTitle('custom');
  elements.assetList.classList.toggle('icon-view', resourceViewMode === 'icons');
  elements.assetList.innerHTML = '<button class="import-custom-image" type="button" data-import-custom-image>＋ 导入自定义贴图</button>';

  customAssetLibrary.assets.forEach((asset) => appendCustomResourceItem(elements.assetList, asset));
}

// [DIY停用-按钮编辑弹窗第一阶段] 保留旧版仅打开蓝色占位弹窗的实现，正式参数编辑器由下方函数接替。
// function openButtonEditorDialog() {
//   if (!elements.buttonEditorDialog.open) {
//     elements.buttonEditorDialog.showModal();
//   }
// }

/* [DIY停用-按钮编辑器13参数交互] 保留上一版 null 字段与参数弹窗逻辑，当前按钮控件制作器只管理四种状态贴图。
// [DIY新增-按钮编辑器参数布局] 根据 null 选项切换对应数值输入框；只影响弹窗 UI，不写入场景数据。
function syncButtonEditorNullableFields(toggle) {
  const fieldKey = toggle.dataset.nullToggle;
  const useNull = toggle.checked;
  elements.buttonEditorDialog.querySelectorAll(`[data-null-fields="${fieldKey}"]`).forEach((field) => {
    field.disabled = useNull;
  });
  const status = elements.buttonEditorDialog.querySelector(`[data-null-status="${fieldKey}"]`);
  if (status) {
    status.textContent = useNull ? status.dataset.nullLabel : '自定义';
    status.classList.toggle('is-inherited', useNull);
  }
}

// [DIY新增-按钮编辑器参数布局] 打开正式参数编辑器，并在打开时同步所有可空参数的初始状态。
function openButtonEditorDialog() {
  elements.buttonEditorDialog.querySelectorAll('[data-null-toggle]').forEach(syncButtonEditorNullableFields);
  if (!elements.buttonEditorDialog.open) {
    elements.buttonEditorDialog.showModal();
  }
}

function renderButtonFolder() {
  activeResourceFolder = 'button';
  setResourceBindingVisibility(false);
  renderAssetTitle('button');
  elements.assetList.classList.remove('icon-view');
  elements.assetList.innerHTML = '<button class="import-custom-image" type="button" data-component-placeholder="按钮">＋ 新增按钮</button>';
}

*/

// 新建与编辑共用同一草稿；编辑时只在确认保存后替换原控件。
function openButtonEditorDialog(componentId = null) {
  const component = componentId ? buttonComponentLibrary.get(componentId) : null;
  if (componentId && !component) return;
  if (activeButtonDraft) buttonComponentLibrary.discardDraft(activeButtonDraft);
  editingButtonComponentId = component?.id ?? null;
  activeButtonDraft = buttonComponentLibrary.createDraft(component);
  elements.buttonComponentName.value = component?.name ?? `按钮控件 ${buttonComponentLibrary.list().length + 1}`;
  elements.buttonEditorTitle.textContent = component ? '编辑按钮控件' : '新建按钮控件';
  elements.createButtonComponent.textContent = component ? '保存修改' : '创建按钮控件';
  elements.buttonComponentMessage.textContent = '';
  elements.createButtonComponent.disabled = !activeButtonDraft.images.default;
  elements.buttonPreviewDisabled.checked = false;
  buttonPreviewInteraction = 'default';
  buttonImageStates.forEach((state) => {
    const image = activeButtonDraft.images[state];
    if (image) renderButtonDraftImage(state, image);
    else resetButtonDraftImage(state);
  });
  renderButtonLivePreview();
  if (!elements.buttonEditorDialog.open) elements.buttonEditorDialog.showModal();
}

// [DIY新增-按钮控件制作器] 按预览区域的可用空间等比缩放：大图缩小、小图放大，始终完整可见。
function fitButtonPreviewImage(imageElement, preview) {
  const availableWidth = Math.max(1, preview.clientWidth - 16);
  const availableHeight = Math.max(1, preview.clientHeight - 16);
  const naturalWidth = imageElement.naturalWidth;
  const naturalHeight = imageElement.naturalHeight;
  if (!naturalWidth || !naturalHeight) return;

  const scale = Math.min(availableWidth / naturalWidth, availableHeight / naturalHeight);
  imageElement.style.width = `${Math.max(1, Math.round(naturalWidth * scale))}px`;
  imageElement.style.height = `${Math.max(1, Math.round(naturalHeight * scale))}px`;
}

// [DIY新增-按钮控件制作器] 把所选图片显示在对应状态卡片中，并保留可识别的文件名。
function renderButtonDraftImage(state, image) {
  const preview = elements.buttonEditorDialog.querySelector(`[data-button-preview="${state}"]`);
  const fileName = elements.buttonEditorDialog.querySelector(`[data-button-file-name="${state}"]`);
  if (!preview || !fileName || !image) return;

  const imageElement = document.createElement('img');
  imageElement.src = image.objectUrl;
  imageElement.alt = `${state} 状态贴图预览`;
  imageElement.addEventListener('load', () => fitButtonPreviewImage(imageElement, preview), { once: true });
  preview.replaceChildren(imageElement);
  fileName.textContent = image.name;
  fileName.title = image.name;
  elements.buttonEditorDialog.querySelector(`[data-button-state-card="${state}"]`)?.classList.add('has-image');
  const clearButton = elements.buttonEditorDialog.querySelector(`[data-clear-button-image="${state}"]`);
  if (clearButton) clearButton.disabled = false;
  renderButtonLivePreview();
}

function resetButtonDraftImage(state) {
  const preview = elements.buttonEditorDialog.querySelector(`[data-button-preview="${state}"]`);
  const fileName = elements.buttonEditorDialog.querySelector(`[data-button-file-name="${state}"]`);
  if (!preview || !fileName) return;
  preview.replaceChildren(Object.assign(document.createElement('span'), {
    className: 'button-state-placeholder',
    textContent: '▧',
  }));
  const isDefault = state === 'default';
  fileName.textContent = isDefault ? '尚未选择贴图' : '未设置，沿用默认';
  fileName.title = '';
  elements.buttonEditorDialog.querySelector(`[data-button-state-card="${state}"]`)?.classList.remove('has-image');
  const clearButton = elements.buttonEditorDialog.querySelector(`[data-clear-button-image="${state}"]`);
  if (clearButton) clearButton.disabled = true;
}

function clearButtonDraftImage(state) {
  if (!activeButtonDraft || !buttonComponentLibrary.clearDraftImage(activeButtonDraft, state)) return;
  resetButtonDraftImage(state);
  elements.createButtonComponent.disabled = !activeButtonDraft.images.default;
  elements.buttonComponentMessage.textContent = state === 'default' ? '默认状态贴图已清空。' : '';
  renderButtonLivePreview();
}

// 编辑器内的试验画布只切换预览状态，不会修改按钮控件或场景节点。
function renderButtonLivePreview() {
  if (!elements.buttonLiveControl || !activeButtonDraft) return;
  const state = elements.buttonPreviewDisabled.checked ? 'disabled' : buttonPreviewInteraction;
  const image = activeButtonDraft.images[state] ?? activeButtonDraft.images.default;
  elements.buttonLiveControl.disabled = elements.buttonPreviewDisabled.checked;
  elements.buttonLiveControl.replaceChildren();
  if (!image) {
    const placeholder = document.createElement('span');
    placeholder.className = 'button-state-placeholder';
    placeholder.textContent = '▧';
    elements.buttonLiveControl.append(placeholder);
    return;
  }
  const previewImage = document.createElement('img');
  previewImage.src = image.objectUrl;
  previewImage.alt = `${state} 状态预览`;
  elements.buttonLiveControl.append(previewImage);
}

function getButtonStateLabel(state) {
  return ({ default: '默认状态', hover: '悬浮状态', pressed: '按下状态', disabled: '禁用状态' })[state] ?? '按钮状态';
}

function clearButtonResourcePickerPreviews() {
  buttonPickerObjectUrls.forEach((objectUrl) => URL.revokeObjectURL(objectUrl));
  buttonPickerObjectUrls.clear();
}

function openButtonResourcePicker(state) {
  if (!activeButtonDraft || !state) return;
  activeButtonPickerState = state;
  activeButtonPickerTab = boundResources ? 'native' : 'custom';
  elements.buttonResourcePickerState.textContent = `为“${getButtonStateLabel(state)}”选择资源区贴图`;
  elements.buttonResourcePickerSearch.value = '';
  renderButtonResourcePicker();
  if (!elements.buttonResourcePickerDialog.open) elements.buttonResourcePickerDialog.showModal();
}

function createButtonPickerItem(source) {
  const item = document.createElement('button');
  item.type = 'button';
  item.className = 'button-resource-picker-item';
  item.dataset.buttonPickerResource = 'true';
  item._buttonPickerSource = source;
  const thumbnail = document.createElement('span');
  thumbnail.className = 'button-resource-picker-thumb';
  const image = document.createElement('img');
  image.src = source.objectUrl;
  image.alt = '';
  thumbnail.append(image);
  const label = document.createElement('span');
  const name = document.createElement('b');
  name.textContent = source.name;
  const detail = document.createElement('small');
  detail.textContent = source.detail;
  label.append(name, detail);
  item.append(thumbnail, label);
  return item;
}

function renderButtonResourcePicker() {
  if (!elements.buttonResourcePickerDialog.open && !activeButtonPickerState) return;
  const renderVersion = ++buttonPickerRenderVersion;
  clearButtonResourcePickerPreviews();
  const query = elements.buttonResourcePickerSearch.value.trim();
  elements.buttonResourcePickerList.replaceChildren();
  document.querySelectorAll('[data-button-picker-tab]').forEach((tab) => {
    tab.classList.toggle('is-active', tab.dataset.buttonPickerTab === activeButtonPickerTab);
  });

  if (activeButtonPickerTab === 'custom') {
    const assets = customAssetLibrary.assets.filter((asset) => matchesPinyinResourceSearch(query, asset.name, asset.id));
    const importButton = document.createElement('button');
    importButton.type = 'button';
    importButton.className = 'button-resource-picker-import';
    importButton.dataset.importButtonPickerCustomImage = 'true';
    importButton.textContent = '＋ 导入自定义贴图';
    elements.buttonResourcePickerList.append(importButton);
    if (!assets.length) {
      const empty = document.createElement('p');
      empty.className = 'button-resource-picker-empty';
      empty.textContent = query ? '没有匹配的自定义贴图。' : '尚未导入自定义贴图。';
      elements.buttonResourcePickerList.append(empty);
      return;
    }
    assets.forEach((asset) => elements.buttonResourcePickerList.append(createButtonPickerItem({
      id: asset.id, name: asset.name, detail: '自定义贴图', source: 'custom', objectUrl: asset.objectUrl, ownsObjectUrl: false,
    })));
    return;
  }

  if (!boundResources) {
    elements.buttonResourcePickerList.textContent = '原生贴图尚未绑定，请先在左侧贴图目录绑定 resources.xml 与 images 文件夹。';
    return;
  }

  const resources = listImageResources(boundResources.manifest).filter((resource) => {
    const catalogEntry = ddImageCatalog.find((entry) => entry.name === resource.id);
    return matchesPinyinResourceSearch(query, resource.id, catalogEntry?.address, catalogEntry?.name);
  });
  if (!resources.length) {
    elements.buttonResourcePickerList.textContent = '没有匹配的原生贴图。';
    return;
  }
  resources.forEach((resource) => {
    const catalogEntry = ddImageCatalog.find((entry) => entry.name === resource.id);
    const loading = document.createElement('div');
    loading.className = 'button-resource-picker-loading';
    loading.textContent = `${resource.id.replace(/^IMAGE_/, '')} · 读取中…`;
    elements.buttonResourcePickerList.append(loading);
    void loadPreviewForResource(resource, boundResources.binding).then((preview) => {
      if (!preview || renderVersion !== buttonPickerRenderVersion || !elements.buttonResourcePickerDialog.open) {
        if (preview) URL.revokeObjectURL(preview.objectUrl);
        return;
      }
      buttonPickerObjectUrls.add(preview.objectUrl);
      const item = createButtonPickerItem({
        id: catalogEntry?.address ?? resource.id,
        name: resource.id.replace(/^IMAGE_/, ''),
        detail: catalogEntry?.address ?? resource.id,
        source: 'native',
        objectUrl: preview.objectUrl,
        ownsObjectUrl: true,
      });
      loading.replaceWith(item);
    }).catch(() => {
      if (renderVersion === buttonPickerRenderVersion) loading.textContent = `${resource.id.replace(/^IMAGE_/, '')} · 未找到文件`;
    });
  });
}

function selectButtonResource(source) {
  if (!activeButtonDraft || !activeButtonPickerState || !source) return;
  const image = buttonComponentLibrary.setDraftImage(activeButtonDraft, activeButtonPickerState, source);
  if (!image) return;
  if (image.ownsObjectUrl) buttonPickerObjectUrls.delete(image.objectUrl);
  renderButtonDraftImage(activeButtonPickerState, image);
  elements.buttonComponentMessage.textContent = activeButtonPickerState === 'default' ? '默认状态贴图已就绪。' : '';
  elements.createButtonComponent.disabled = !activeButtonDraft.images.default;
  elements.buttonResourcePickerDialog.close();
}

// 创建或保存同一个按钮控件资源；画布节点只通过 componentId 引用它。
function createButtonComponentFromDraft() {
  if (!activeButtonDraft?.images.default) {
    elements.buttonComponentMessage.textContent = '请先选择默认状态贴图。';
    return;
  }

  const name = elements.buttonComponentName.value.trim() || `按钮控件 ${buttonComponentLibrary.list().length + 1}`;
  const component = editingButtonComponentId
    ? buttonComponentLibrary.updateDraft(editingButtonComponentId, activeButtonDraft, name)
    : buttonComponentLibrary.addDraft(activeButtonDraft, name);
  if (!component) {
    elements.buttonComponentMessage.textContent = '按钮控件创建失败，请重新选择默认贴图。';
    return;
  }

  // [DIY新增-按钮控件制作器] 成功创建后将草稿图片所有权交给资源库，关闭弹窗时不再释放这些预览 URL。
  activeButtonDraft = null;
  editingButtonComponentId = null;
  elements.buttonEditorDialog.close();
  if (activeResourceFolder === 'button') renderButtonFolder();
  renderSceneNodes();
  selectNode(activeNodeId);
}

// [DIY停用-按钮编辑器参数布局] 保留第二阶段旧版按钮资源目录占位实现，当前由控件资源列表接替。
/*
function renderButtonFolder() {
  activeResourceFolder = 'button';
  setResourceBindingVisibility(false);
  renderAssetTitle('button');
  elements.assetList.classList.remove('icon-view');
  elements.assetList.innerHTML = '<button class="import-custom-image" type="button" data-component-placeholder="按钮">＋ 新增按钮</button>';
}
*/

// [DIY新增-按钮控件资源栏] 将已创建的按钮控件显示为资源项，供后续接入拖拽画布功能。
function renderButtonFolder() {
  activeResourceFolder = 'button';
  setResourceBindingVisibility(false);
  renderAssetTitle('button');
  elements.assetList.classList.remove('icon-view');
  elements.assetList.innerHTML = '';

  const addButton = document.createElement('button');
  addButton.className = 'import-custom-image';
  addButton.type = 'button';
  addButton.dataset.componentPlaceholder = '按钮';
  addButton.textContent = '＋ 新增按钮控件';
  elements.assetList.append(addButton);

  const components = buttonComponentLibrary.list();
  if (!components.length) {
    const empty = document.createElement('div');
    empty.className = 'button-resource-empty';
    empty.textContent = '创建的按钮控件会显示在这里';
    elements.assetList.append(empty);
    return;
  }

  components.forEach((component) => elements.assetList.append(createButtonResourceItem(component)));
}

function requestDeleteButtonComponent(componentId) {
  const component = buttonComponentLibrary.get(componentId);
  if (!component) return;
  pendingButtonDeleteId = component.id;
  elements.buttonDeleteMessage.textContent = `确定删除“${component.name}”吗？删除后将无法继续编辑此按钮控件。`;
  if (!elements.buttonDeleteDialog.open) elements.buttonDeleteDialog.showModal();
}

function confirmDeleteButtonComponent() {
  if (!pendingButtonDeleteId) return;
  buttonComponentLibrary.remove(pendingButtonDeleteId);
  pendingButtonDeleteId = null;
  elements.buttonDeleteDialog.close();
  if (activeResourceFolder === 'button') renderButtonFolder();
  renderSceneNodes();
  selectNode(activeNodeId);
}

function renderTextFolder() {
  activeResourceFolder = 'text';
  setResourceBindingVisibility(false);
  renderAssetTitle('text');
  elements.assetList.classList.remove('icon-view');
  elements.assetList.innerHTML = '<button class="import-custom-image" type="button" data-component-placeholder="文字">＋ 新增文字</button>';
}

function renderImageFolder() {
  activeResourceFolder = 'images';
  setResourceBindingVisibility(true);
  renderAssetTitle('images');
  elements.assetList.classList.remove('icon-view');
  elements.assetList.innerHTML = `
    ${boundResources ? `
      <button class="asset-item resource-folder" data-open-native-folder type="button">
        <span class="asset-thumb component-image">▰</span><span><b>原生贴图</b><small>已加载 · 点击浏览图片</small></span>
      </button>` : ''}
    <button class="asset-item resource-folder" data-open-custom-folder type="button">
      <span class="asset-thumb component-custom">▰</span><span><b>自定义贴图</b><small>${customAssetLibrary.assets.length} 个贴图</small></span>
    </button>
  `;
}

function renderResourceRoot() {
  activeResourceFolder = 'root';
  setResourceBindingVisibility(false);
  renderAssetTitle('root');
  elements.assetList.classList.remove('icon-view');
  elements.assetList.innerHTML = `
    <button class="asset-item resource-folder" data-open-image-folder type="button">
      <span class="asset-thumb component-image">▰</span><span><b>贴图</b><small>${boundResources ? '原生贴图已加载' : '原生贴图未绑定'} · ${customAssetLibrary.assets.length} 个自定义贴图</small></span>
    </button>
    <button class="asset-item resource-component" data-open-button-folder type="button" aria-label="按钮组件">
      <span class="asset-thumb component-button">▣</span><span><b>按钮</b><small>${buttonComponentLibrary.list().length} 个控件</small></span>
    </button>
    <button class="asset-item resource-component" data-open-text-folder type="button" aria-label="文字组件">
      <span class="asset-thumb component-font">T</span><span><b>文字</b><small>组件</small></span>
    </button>
  `;
}

function renderSceneNodes() {
  elements.sceneCards.innerHTML = sceneState.nodes.map((node) => `
    <button class="scene-card ${node.type === '图片' ? 'scene-image-node' : ''} ${node.type === '按钮' ? 'scene-button-node' : ''}" type="button" aria-label="${node.name}" data-node-id="${node.id}" style="z-index:${node.drawOrder};left:${node.x / 8}%;top:${node.y / 6}%;width:${node.width / 8}%;height:${node.height / 6}%;">
      ${renderNodeArtwork(node)}
    </button>
  `).join('');
  renderLayerList();
}

// [DIY停用-图层列表旧版] 保留原先单层列表渲染方式；当前改为文件夹与图层树形视觉结构。
/*
function renderLayerList() {
  elements.layerList.innerHTML = [...sceneState.nodes].sort((a, b) => b.drawOrder - a.drawOrder).map((node) => `
    <button class="layer-row" type="button" data-node-id="${node.id}"><span>${node.type === '图片' ? '▧' : '▣'}</span>${node.name}<small>${node.type}</small></button>
  `).join('');
}

*/

// [DIY新增-PS风格图层树] 仅调整图层面板的视觉层级；文件夹目前是静态分组，不新增分组编辑功能。
function renderLayerList() {
  const nodes = [...sceneState.nodes].sort((a, b) => b.drawOrder - a.drawOrder);
  const tree = document.createElement('div');
  tree.className = 'layer-tree';

  const folderRow = document.createElement('div');
  folderRow.className = 'layer-folder-row';
  const folderChevron = document.createElement('span');
  folderChevron.className = 'layer-folder-chevron';
  folderChevron.textContent = '⌄';
  const folderIcon = document.createElement('span');
  folderIcon.className = 'layer-folder-icon';
  folderIcon.textContent = '📁';
  const folderName = document.createElement('b');
  folderName.textContent = 'Page01';
  const folderCount = document.createElement('small');
  folderCount.textContent = `${nodes.length} 个图层`;
  folderRow.append(folderChevron, folderIcon, folderName, folderCount);
  tree.append(folderRow);

  const children = document.createElement('div');
  children.className = 'layer-tree-children';
  if (!nodes.length) {
    const empty = document.createElement('div');
    empty.className = 'layer-tree-empty';
    empty.textContent = '此文件夹中暂无图层';
    children.append(empty);
  }

  for (const node of nodes) {
    const row = document.createElement('button');
    row.className = 'layer-row';
    row.type = 'button';
    row.dataset.nodeId = node.id;
    row.setAttribute('aria-label', `${node.name}，${node.type}图层`);

    const indent = document.createElement('span');
    indent.className = 'layer-row-indent';
    const thumbnail = document.createElement('span');
    thumbnail.className = 'layer-thumbnail';
    const previewUrl = node.previewUrl || node.framePreviewUrl || getButtonNodeImage(node)?.objectUrl || '';
    if (previewUrl) {
      const image = document.createElement('img');
      image.src = previewUrl;
      image.alt = '';
      thumbnail.append(image);
    } else {
      thumbnail.textContent = node.type === '图片' ? '▧' : '▣';
    }
    const name = document.createElement('span');
    name.className = 'layer-row-name';
    name.textContent = node.name;
    const type = document.createElement('small');
    type.className = 'layer-row-type';
    type.textContent = node.type;
    const visibility = document.createElement('span');
    visibility.className = 'layer-row-visibility';
    visibility.textContent = '◉';
    visibility.setAttribute('aria-hidden', 'true');
    row.append(indent, thumbnail, name, type, visibility);
    children.append(row);
  }

  tree.append(children);
  elements.layerList.replaceChildren(tree);
}

function renderCanvasPreferences() {
  elements.sceneFrame.classList.toggle('show-grid', canvasPreferences.gridVisible);
  elements.sceneFrame.classList.toggle('grid-in-front', canvasPreferences.gridInFront);
  elements.sceneFrame.style.setProperty('--scene-grid-x', `${(canvasPreferences.gridSize / 800) * 100}%`);
  elements.sceneFrame.style.setProperty('--scene-grid-y', `${(canvasPreferences.gridSize / 600) * 100}%`);
  elements.sceneFrame.style.setProperty('--scene-grid-opacity', String(canvasPreferences.gridOpacity / 100));
  elements.gridSelect.value = canvasPreferences.gridVisible ? String(canvasPreferences.gridSize) : 'off';
  elements.gridOpacity.value = String(canvasPreferences.gridOpacity);
  elements.gridOpacityValue.value = `${canvasPreferences.gridOpacity}%`;
  elements.gridOpacityValue.textContent = `${canvasPreferences.gridOpacity}%`;
  elements.gridInFront.checked = canvasPreferences.gridInFront;
  elements.snapGridEnabled.checked = canvasPreferences.gridSnapSelected;
  elements.snapControlsEnabled.checked = canvasPreferences.controlSnapSelected;
}

function getButtonNodeImage(node, interaction = 'default') {
  if (node?.type !== '按钮') return null;
  const component = buttonComponentLibrary.get(node.componentId);
  if (!component) return null;
  const state = node.disabled ? 'disabled' : interaction;
  return component.images[state] ?? component.images.default ?? null;
}

function renderNodeArtwork(node) {
  if (node.type === '按钮') {
    const image = getButtonNodeImage(node);
    if (image) return `<img class="scene-image scene-button-image" src="${image.objectUrl}" alt="${node.name}" />`;
    return '<span class="ddimage-unavailable">按钮控件<small>默认状态贴图不可用</small></span>';
  }
  if (node.type === '图片' && node.previewUrl) {
    return `<img class="scene-image" src="${node.previewUrl}" alt="${node.name}" />`;
  }
  if (node.framePreviewUrl) {
    return `<img class="scene-ddimage" src="${node.framePreviewUrl}" alt="${node.ddImage}" />`;
  }
  if (node.ddImageStatus) {
    return `<span class="ddimage-unavailable">${node.ddImage}<small>${node.ddImageStatus}</small></span>`;
  }
  return '<span class="card-placeholder" aria-hidden="true"></span>';
}

async function refreshSceneDDImages() {
  if (!boundResources) return;

  await Promise.all(sceneState.nodes.map(async (node) => {
    if (node.type === '图片') return;
    const catalogEntry = findDDImage(node.ddImage);
    const preview = catalogEntry ? await loadPreviewForDDImage(catalogEntry, boundResources) : null;
    if (node.framePreviewUrl) URL.revokeObjectURL(node.framePreviewUrl);
    if (preview) {
      node.framePreviewUrl = preview.objectUrl;
      node.ddImageStatus = null;
      sceneImageUrls.add(preview.objectUrl);
    } else {
      node.framePreviewUrl = null;
      node.ddImageStatus = catalogEntry ? `${catalogEntry.address} · 未找到文件` : '未找到 DDImage 映射';
    }
  }));
  renderSceneNodes();
}

function setPreviewMessage(message) {
  elements.ddImagePreview.replaceChildren();
  const label = document.createElement('span');
  label.textContent = message;
  elements.ddImagePreview.append(label);
}

async function renderDDImagePreview(node) {
  if (!node) {
    elements.ddImageName.textContent = '未选中节点';
    elements.ddImageInfo.textContent = '';
    setPreviewMessage('请选择或拖入一个图片');
    return;
  }
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }

  if (node.type === '按钮') {
    const component = buttonComponentLibrary.get(node.componentId);
    const image = getButtonNodeImage(node);
    elements.ddImageName.textContent = component?.name ?? '未找到按钮控件';
    elements.ddImageInfo.textContent = image ? (node.disabled ? '按钮控件 · 禁用状态' : '按钮控件 · 默认状态') : '按钮控件资源不可用';
    if (!image) {
      setPreviewMessage('按钮贴图不可用');
      return;
    }
    const previewImage = new Image();
    previewImage.src = image.objectUrl;
    previewImage.alt = component?.name ?? '按钮控件';
    elements.ddImagePreview.replaceChildren(previewImage);
    return;
  }

  const customAsset = customAssetLibrary.get(node.ddImage);
  if (customAsset) {
    elements.ddImageName.textContent = customAsset.name;
    elements.ddImageInfo.textContent = '自定义贴图';
    const image = new Image();
    image.src = customAsset.objectUrl;
    image.alt = customAsset.name;
    elements.ddImagePreview.replaceChildren(image);
    return;
  }

  const catalogEntry = findDDImage(node.ddImage)
    ?? ddImageCatalog.find((entry) => entry.address.toLowerCase() === String(node.ddImage).toLowerCase());
  elements.ddImageName.textContent = node.ddImage;
  elements.ddImageInfo.textContent = catalogEntry ? catalogEntry.name : '未找到 DDImage 映射';

  if (!boundResources || !catalogEntry) {
    setPreviewMessage('资源未绑定');
    return;
  }

  setPreviewMessage('读取图片中…');
  const preview = await loadPreviewForDDImage(catalogEntry, boundResources);
  if (!preview || activeNodeId !== node.id) {
    if (preview) URL.revokeObjectURL(preview.objectUrl);
    setPreviewMessage(`${node.ddImage} · 未找到文件`);
    elements.ddImageInfo.textContent = `${catalogEntry.name} · 未找到文件`;
    return;
  }

  previewObjectUrl = preview.objectUrl;
  const image = new Image();
  image.src = preview.objectUrl;
  image.alt = catalogEntry.name;
  elements.ddImagePreview.replaceChildren(image);
  elements.ddImageInfo.textContent = `${catalogEntry.name} · ${preview.resource.folder}/${preview.resource.path}`;
}

function syncButtonNodeProperties(node) {
  const isButton = node?.type === '按钮';
  elements.buttonNodeProperties.hidden = !isButton;
  if (!isButton) {
    elements.buttonComponentReference.value = '';
    elements.buttonNodeDisabled.checked = false;
    return;
  }
  const component = buttonComponentLibrary.get(node.componentId);
  elements.buttonComponentReference.value = component?.name ?? '未找到按钮控件';
  elements.buttonNodeDisabled.checked = Boolean(node.disabled);
}

function selectNode(nodeId) {
  const node = getNode(nodeId);
  if (!node) {
    activeNodeId = null;
    document.querySelectorAll('[data-node-id]').forEach((element) => element.classList.remove('is-selected'));
    elements.selectedName.textContent = '未选中节点';
    elements.selectedType.textContent = 'Scene 节点';
    elements.nodeName.value = '';
    elements.positionX.value = '';
    elements.positionY.value = '';
    elements.nodeWidth.value = '';
    elements.nodeHeight.value = '';
    elements.drawOrder.value = '';
    elements.actionValue.value = '';
    syncButtonNodeProperties(null);
    elements.statusCoordinate.textContent = '—';
    void renderDDImagePreview(null);
    return;
  }
  activeNodeId = node.id;
  document.querySelectorAll('[data-node-id]').forEach((element) => {
    element.classList.toggle('is-selected', element.dataset.nodeId === node.id);
  });

  elements.selectedName.textContent = node.name;
  elements.selectedType.textContent = `${node.type} · Scene 节点`;
  elements.nodeName.value = node.name;
  elements.positionX.value = node.x;
  elements.positionY.value = node.y;
  elements.nodeWidth.value = node.width;
  elements.nodeHeight.value = node.height;
  elements.drawOrder.value = node.drawOrder;
  elements.actionValue.value = node.action;
  syncButtonNodeProperties(node);
  elements.statusCoordinate.textContent = `${node.x}, ${node.y}`;
  void renderDDImagePreview(node);
}

function setResourceState({ ready, message, detail }) {
  elements.resourceStatus.textContent = message;
  elements.resourceBindingDetail.textContent = detail;
  elements.resourceStatusDot.classList.toggle('is-error', !ready);
}

function updateBindingChoices() {
  elements.selectedXmlFile.textContent = pendingBinding.resourcesXmlHandle?.name ?? pendingBinding.resourcesXmlFile?.name ?? '尚未选择';
  elements.selectedImagesDirectory.textContent = pendingBinding.imagesDirectoryHandle?.name ?? pendingBinding.imagesDirectoryName ?? '尚未选择';
  elements.reloadBoundResources.disabled = !hasPendingBinding();
}

function hasPendingBinding() {
  return Boolean(
    (pendingBinding.resourcesXmlHandle || pendingBinding.resourcesXmlFile)
    && (pendingBinding.imagesDirectoryHandle || pendingBinding.imagesFiles?.length),
  );
}

function showResourceDialog(message) {
  elements.resourceDialogMessage.textContent = message;
  updateBindingChoices();
  if (!elements.resourceDialog.open) elements.resourceDialog.showModal();
}

async function ensureReadPermission(handle, requestPermission) {
  if (!handle) return false;
  if (typeof handle.queryPermission !== 'function') return true;
  const options = { mode: 'read' };
  const current = await handle.queryPermission(options);
  if (current === 'granted') return true;
  return requestPermission && (await handle.requestPermission(options)) === 'granted';
}

async function checkBoundResources({ requestPermission = false, warn = true } = {}) {
  boundResources = null;
  setResourceState({ ready: false, message: '本地资源：检查中…', detail: '正在读取 resources.xml 与 images…' });

  try {
    if (!hasPendingBinding()) {
      throw new Error('请选择 resources.xml 和 images 文件夹。');
    }
    const hasXmlPermission = await ensureReadPermission(pendingBinding.resourcesXmlHandle ?? pendingBinding.resourcesXmlFile, requestPermission);
    const hasImagesPermission = await ensureReadPermission(pendingBinding.imagesDirectoryHandle ?? pendingBinding.imagesFiles?.[0], requestPermission);
    if (!hasXmlPermission || !hasImagesPermission) {
      throw new Error('尚未授予读取本地资源的权限，请重新选择并确认。');
    }
    boundResources = await loadBoundResources(pendingBinding);
    if (pendingBinding.resourcesXmlHandle && pendingBinding.imagesDirectoryHandle) {
      await saveResourceBinding(pendingBinding);
    }
    setResourceState({
      ready: true,
      message: '本地资源：已绑定',
      detail: `resources.xml 与 images 已就绪 · ${boundResources.manifest.size} 个资源定义`,
    });
    await refreshSceneDDImages();
    if (elements.resourceDialog.open) elements.resourceDialog.close();
  } catch (error) {
    setResourceState({ ready: false, message: '本地资源：未绑定', detail: error.message });
    if (warn && localStorage.getItem(warningMuteKey) !== '1') {
      showResourceDialog('请同时选择 resources.xml 和 images 文件夹；两者齐全后才能显示 DDImage 预览。');
    }
  }

  renderResourceRoot();
  void renderDDImagePreview(getNode(activeNodeId));
}

async function restoreSavedResourceBinding() {
  try {
    const savedBinding = await loadSavedResourceBinding();
    if (savedBinding?.resourcesXmlHandle && savedBinding?.imagesDirectoryHandle) {
      pendingBinding = savedBinding;
    }
  } catch {
    // Browser may deny persisted file handles; opening the selector is the safe fallback.
  }
  updateBindingChoices();
  await checkBoundResources({ warn: true });
}

async function chooseResourcesXml() {
  if (!window.showOpenFilePicker) {
    elements.xmlFileInput.click();
    return;
  }
  try {
    const [handle] = await window.showOpenFilePicker({
      multiple: false,
      types: [{ description: 'resources.xml', accept: { 'application/xml': ['.xml'], 'text/xml': ['.xml'] } }],
    });
    pendingBinding = { ...pendingBinding, resourcesXmlHandle: handle, resourcesXmlFile: null };
    updateBindingChoices();
    if (hasPendingBinding()) void checkBoundResources({ requestPermission: true });
  } catch (error) {
    if (error.name !== 'AbortError') throw error;
  }
}

async function chooseImagesDirectory() {
  if (!window.showDirectoryPicker) {
    elements.imagesDirectoryInput.click();
    return;
  }
  try {
    const handle = await window.showDirectoryPicker({ mode: 'read' });
    pendingBinding = { ...pendingBinding, imagesDirectoryHandle: handle, imagesFiles: null, imagesDirectoryName: null };
    updateBindingChoices();
    if (hasPendingBinding()) void checkBoundResources({ requestPermission: true });
  } catch (error) {
    if (error.name !== 'AbortError') throw error;
  }
}

function insertDroppedImage({ resourceId, point, previewUrl, dimensions, customAsset, resource }) {
  const catalogEntry = resource ? ddImageCatalog.find((entry) => entry.name === resource.id) : null;
  const position = snapNodePosition({
    x: point.x,
    y: point.y,
    width: dimensions.width,
    height: dimensions.height,
  });
  const node = sceneState.addImageNode({
    name: customAsset?.name ?? resource.id.replace(/^IMAGE_/, ''),
    ddImage: customAsset?.id ?? catalogEntry?.address ?? resource.id,
    x: position.x,
    y: position.y,
    width: dimensions.width,
    height: dimensions.height,
  });
  node.previewUrl = previewUrl;
  renderSceneNodes();
  selectNode(node.id);
}

async function addDroppedImage(resourceId, event, sourceItem = null) {
  const point = pointerToScene(event);
  const customAsset = customAssetLibrary.get(resourceId);
  const resource = boundResources?.manifest.get(resourceId) ?? null;
  if (!customAsset && !resource) return;

  // 用户已经看见并拖动的缩略图可直接作为画布图片，避免二次异步读取造成“放下后才出现”。
  const sourceImage = sourceItem?.querySelector('img');
  if (sourceImage?.currentSrc && sourceImage.naturalWidth > 0 && sourceImage.naturalHeight > 0) {
    insertDroppedImage({
      resourceId,
      point,
      previewUrl: sourceImage.currentSrc,
      dimensions: { width: sourceImage.naturalWidth, height: sourceImage.naturalHeight },
      customAsset,
      resource,
    });
    return;
  }

  const preview = customAsset
    ? { objectUrl: customAsset.objectUrl, isCustom: true }
    : await loadPreviewForResource(resource, boundResources.binding);
  if (!preview) return;
  const dimensions = await readImageDimensions(preview.objectUrl);
  if (!dimensions) {
    if (!preview.isCustom) URL.revokeObjectURL(preview.objectUrl);
    return;
  }
  insertDroppedImage({ resourceId, point, previewUrl: preview.objectUrl, dimensions, customAsset, resource });
  if (!preview.isCustom) sceneImageUrls.add(preview.objectUrl);
}

// 按钮控件从资源栏拖入时，只记录控件 ID；画布节点始终使用该资源的当前四状态配置。
async function addDroppedButton(componentId, event) {
  const component = buttonComponentLibrary.get(componentId);
  const defaultImage = component?.images.default;
  if (!component || !defaultImage) return;

  const dimensions = await readImageDimensions(defaultImage.objectUrl);
  if (!dimensions) return;
  const point = pointerToScene(event);
  const position = snapNodePosition({
    x: point.x,
    y: point.y,
    width: dimensions.width,
    height: dimensions.height,
  });
  const node = sceneState.addButtonNode({
    name: component.name,
    componentId: component.id,
    x: position.x,
    y: position.y,
    width: dimensions.width,
    height: dimensions.height,
  });
  renderSceneNodes();
  selectNode(node.id);
}

function pointerToScene(event) {
  const box = elements.sceneFrame.getBoundingClientRect();
  return {
    x: ((event.clientX - box.left) / box.width) * 800,
    y: ((event.clientY - box.top) / box.height) * 600,
  };
}

function readImageDimensions(objectUrl) {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => resolve(null);
    image.src = objectUrl;
  });
}

function pointerIsOverScene(event) {
  const box = elements.sceneFrame.getBoundingClientRect();
  return event.clientX >= box.left && event.clientX <= box.right
    && event.clientY >= box.top && event.clientY <= box.bottom;
}

function snapNodePosition({ x, y, width, height, excludeNodeId = null }) {
  const snappedX = canvasPreferences.snap(x);
  const snappedY = canvasPreferences.snap(y);
  if (!canvasPreferences.controlSnapEnabled) return { x: snappedX, y: snappedY, guides: { x: null, y: null } };

  return controlAlignmentSnapper.align({
    x: snappedX,
    y: snappedY,
    width,
    height,
    nodes: sceneState.nodes,
    excludeNodeId,
    // 控件对齐只在接近已有控件的对齐线时触发，避免远距离跳动。
    threshold: Math.min(12, Math.max(4, canvasPreferences.gridSize / 4)),
  });
}

function deleteCanvasNode(nodeId) {
  const removed = sceneState.removeNode(nodeId);
  if (!removed) return;
  clearAlignmentGuides();
  activeNodeId = sceneState.nodes[0]?.id ?? null;
  renderSceneNodes();
  selectNode(activeNodeId);
}

function copySelectedCanvasNode() {
  const node = getNode(activeNodeId);
  if (!node) return false;
  canvasClipboard = { ...node };
  return true;
}

function pasteCanvasNode() {
  const node = sceneState.pasteNode(canvasClipboard);
  if (!node) return false;
  renderSceneNodes();
  selectNode(node.id);
  return true;
}

function changeSelectedDrawOrder(delta) {
  const node = sceneState.changeDrawOrder(activeNodeId, delta);
  if (!node) return false;
  const nodeElement = elements.sceneCards.querySelector(`[data-node-id="${node.id}"]`);
  if (nodeElement) nodeElement.style.zIndex = node.drawOrder;
  renderLayerList();
  selectNode(node.id);
  return true;
}

function clearAlignmentGuides() {
  elements.alignmentGuides.hidden = true;
  elements.alignmentGuideX.hidden = true;
  elements.alignmentGuideY.hidden = true;
  elements.sceneCards.querySelectorAll('.is-alignment-target').forEach((element) => element.classList.remove('is-alignment-target'));
}

function renderAlignmentGuides(guides, movingNode) {
  clearAlignmentGuides();
  const guideEntries = [
    { axis: 'x', guide: guides?.x, element: elements.alignmentGuideX },
    { axis: 'y', guide: guides?.y, element: elements.alignmentGuideY },
  ];
  let hasGuide = false;

  guideEntries.forEach(({ axis, guide, element }) => {
    if (!guide) return;
    const target = getNode(guide.candidate.id);
    if (!target) return;
    const movingStart = axis === 'x' ? movingNode.y : movingNode.x;
    const movingSize = axis === 'x' ? movingNode.height : movingNode.width;
    const guideStart = Math.min(movingStart, guide.candidate.crossStart);
    const guideEnd = Math.max(movingStart + movingSize, guide.candidate.crossStart + guide.candidate.crossSize);
    element.hidden = false;
    if (axis === 'x') {
      element.style.left = `${guide.position / 8}%`;
      element.style.top = `${guideStart / 6}%`;
      element.style.height = `${(guideEnd - guideStart) / 6}%`;
    } else {
      element.style.left = `${guideStart / 8}%`;
      element.style.top = `${guide.position / 6}%`;
      element.style.width = `${(guideEnd - guideStart) / 8}%`;
    }
    elements.sceneCards.querySelector(`[data-node-id="${guide.candidate.id}"]`)?.classList.add('is-alignment-target');
    hasGuide = true;
  });

  elements.alignmentGuides.hidden = !hasGuide;
}

function makeResourceDragPreview(resourceItem) {
  const preview = document.createElement('div');
  preview.className = 'pointer-drag-preview';
  const sourceImage = resourceItem.querySelector('img');
  if (sourceImage?.src) {
    const image = document.createElement('img');
    image.src = sourceImage.src;
    image.alt = '';
    preview.append(image);
  }
  document.body.append(preview);
  return preview;
}

function updateResourceDragPreview(event) {
  if (!resourceDrag?.preview) return;
  resourceDrag.preview.style.left = `${event.clientX}px`;
  resourceDrag.preview.style.top = `${event.clientY}px`;
}

function clearResourceDrag() {
  resourceDrag?.preview?.remove();
  document.body.classList.remove('is-resource-dragging');
  elements.sceneFrame.classList.remove('is-drop-target');
  elements.assetList.querySelectorAll('[data-resource-id], [data-button-component-id]').forEach((item) => item.classList.remove('selected', 'is-dragging'));
  resourceDrag = null;
}

function moveCanvasNode(event) {
  if (!canvasMove || canvasMove.pointerId !== event.pointerId) return;
  const node = getNode(canvasMove.nodeId);
  const point = pointerToScene(event);
  // 与图像编辑器一致：数据坐标不受画布边界约束，画布自身 overflow:hidden 负责裁剪。
  const position = snapNodePosition({
    x: point.x - canvasMove.offsetX,
    y: point.y - canvasMove.offsetY,
    width: node.width,
    height: node.height,
    excludeNodeId: node.id,
  });
  const { x, y } = position;
  canvasMove.moved = true;
  node.x = x;
  node.y = y;
  canvasMove.element.style.left = `${x / 8}%`;
  canvasMove.element.style.top = `${y / 6}%`;
  elements.positionX.value = x;
  elements.positionY.value = y;
  elements.statusCoordinate.textContent = `${x}, ${y}`;
  renderAlignmentGuides(position.guides, node);
}

function closeCanvasDropdowns() {
  elements.gridMenu.removeAttribute('open');
  elements.snapMenu.removeAttribute('open');
}

function attachEvents() {
  document.addEventListener('click', (event) => {
    const nodeElement = event.target.closest('[data-node-id]');
    if (nodeElement) selectNode(nodeElement.dataset.nodeId);
    const resourceNavigation = event.target.closest('[data-open-image-folder], [data-open-native-folder], [data-open-custom-folder], [data-open-button-folder], [data-open-text-folder], [data-resource-folder]');
    if (resourceNavigation) clearAssetSearch();
    if (event.target.closest('[data-open-image-folder]')) renderImageFolder();
    if (event.target.closest('[data-open-native-folder]')) renderNativeImageFolder();
    if (event.target.closest('[data-open-custom-folder]')) renderCustomImageFolder();
    if (event.target.closest('[data-open-button-folder]')) renderButtonFolder();
    if (event.target.closest('[data-open-text-folder]')) renderTextFolder();
    const folderButton = event.target.closest('[data-resource-folder]');
    if (folderButton) {
      const folder = folderButton.dataset.resourceFolder;
      if (folder === 'root') renderResourceRoot();
      if (folder === 'images') renderImageFolder();
      if (folder === 'button') renderButtonFolder();
      if (folder === 'text') renderTextFolder();
    }
    if (event.target.closest('[data-import-custom-image]')) {
      elements.customImageInput.value = '';
      elements.customImageInput.click();
    }
    if (event.target.closest('[data-import-button-picker-custom-image]')) {
      elements.customImageInput.value = '';
      elements.customImageInput.click();
    }
    // [DIY新增-按钮控件制作器] 打开控件制作器或关闭弹窗。
    if (event.target.closest('[data-component-placeholder="按钮"]')) openButtonEditorDialog();
    if (event.target.closest('[data-close-button-editor]')) {
      if (elements.buttonResourcePickerDialog.open) elements.buttonResourcePickerDialog.close();
      elements.buttonEditorDialog.close();
    }
    if (event.target.closest('[data-close-button-resource-picker]')) elements.buttonResourcePickerDialog.close();
    const clearButtonImage = event.target.closest('[data-clear-button-image]');
    if (clearButtonImage) clearButtonDraftImage(clearButtonImage.dataset.clearButtonImage);
    const editButtonComponent = event.target.closest('[data-edit-button-component]');
    if (editButtonComponent) openButtonEditorDialog(editButtonComponent.dataset.editButtonComponent);
    const deleteButtonComponent = event.target.closest('[data-delete-button-component]');
    if (deleteButtonComponent) requestDeleteButtonComponent(deleteButtonComponent.dataset.deleteButtonComponent);
    if (event.target.closest('[data-cancel-button-delete]')) elements.buttonDeleteDialog.close();
    if (event.target.closest('[data-confirm-button-delete]')) confirmDeleteButtonComponent();
    // 按钮状态贴图只从制作器资源选择器读取，不调用系统文件选择框。
    const buttonImagePicker = event.target.closest('[data-pick-button-image]');
    if (buttonImagePicker) openButtonResourcePicker(buttonImagePicker.dataset.pickButtonImage);
    const buttonPickerTab = event.target.closest('[data-button-picker-tab]');
    if (buttonPickerTab) {
      activeButtonPickerTab = buttonPickerTab.dataset.buttonPickerTab;
      renderButtonResourcePicker();
    }
    const buttonPickerItem = event.target.closest('[data-button-picker-resource]');
    if (buttonPickerItem?._buttonPickerSource) selectButtonResource(buttonPickerItem._buttonPickerSource);
    const viewButton = event.target.closest('[data-resource-view]');
    if (viewButton) {
      resourceViewMode = viewButton.dataset.resourceView;
      if (activeResourceFolder === 'native') renderNativeImageFolder();
      if (activeResourceFolder === 'custom') renderCustomImageFolder();
    }
  });
  // [DIY停用-按钮编辑器 null 字段事件] 上一版 13 参数面板已停用，保留旧事件代码作为回滚记录。
  /*
  elements.buttonEditorDialog.addEventListener('change', (event) => {
    const nullableToggle = event.target.closest('[data-null-toggle]');
    if (nullableToggle) syncButtonEditorNullableFields(nullableToggle);
  });
  */

  elements.buttonResourcePickerSearch.addEventListener('input', renderButtonResourcePicker);
  elements.assetSearch.addEventListener('input', () => {
    assetSearchQuery = elements.assetSearch.value.trim();
    if (assetSearchQuery) {
      renderAssetSearchResults();
      return;
    }
    if (activeResourceFolder === 'native') renderNativeImageFolder();
    else if (activeResourceFolder === 'custom') renderCustomImageFolder();
    else if (activeResourceFolder === 'button') renderButtonFolder();
    else if (activeResourceFolder === 'text') renderTextFolder();
    else if (activeResourceFolder === 'images') renderImageFolder();
    else renderResourceRoot();
  });

  elements.buttonDeleteDialog.addEventListener('close', () => {
    pendingButtonDeleteId = null;
  });

  // [DIY新增-按钮控件创建] 创建后进入左侧按钮资源目录；不触发画布节点创建。
  elements.createButtonComponent.addEventListener('click', createButtonComponentFromDraft);

  elements.buttonPreviewDisabled.addEventListener('change', () => {
    buttonPreviewInteraction = 'default';
    renderButtonLivePreview();
  });
  elements.buttonLiveControl.addEventListener('pointerenter', () => {
    if (elements.buttonPreviewDisabled.checked) return;
    buttonPreviewInteraction = 'hover';
    renderButtonLivePreview();
  });
  elements.buttonLiveControl.addEventListener('pointerleave', () => {
    if (elements.buttonPreviewDisabled.checked) return;
    buttonPreviewInteraction = 'default';
    renderButtonLivePreview();
  });
  elements.buttonLiveControl.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || elements.buttonPreviewDisabled.checked) return;
    buttonPreviewInteraction = 'pressed';
    renderButtonLivePreview();
    event.preventDefault();
  });
  elements.buttonLiveControl.addEventListener('pointerup', () => {
    if (elements.buttonPreviewDisabled.checked) return;
    buttonPreviewInteraction = 'hover';
    renderButtonLivePreview();
  });

  elements.buttonNodeDisabled.addEventListener('change', () => {
    const node = getNode(activeNodeId);
    if (!node || node.type !== '按钮') return;
    node.disabled = elements.buttonNodeDisabled.checked;
    renderSceneNodes();
    selectNode(node.id);
  });

  // [DIY新增-按钮控件草稿回收] 用户取消或按 Escape 关闭弹窗时，释放尚未创建的临时图片 URL。
  elements.buttonEditorDialog.addEventListener('close', () => {
    if (elements.buttonResourcePickerDialog.open) elements.buttonResourcePickerDialog.close();
    if (activeButtonDraft) buttonComponentLibrary.discardDraft(activeButtonDraft);
    activeButtonDraft = null;
    editingButtonComponentId = null;
  });

  elements.buttonResourcePickerDialog.addEventListener('close', () => {
    ++buttonPickerRenderVersion;
    clearButtonResourcePickerPreviews();
    activeButtonPickerState = null;
  });

  document.addEventListener('pointerdown', (event) => {
    if (event.target.closest('.canvas-dropdown')) return;
    closeCanvasDropdowns();
  }, true);

  elements.assetList.addEventListener('pointerdown', (event) => {
    if (event.target.closest('[data-edit-button-component], [data-delete-button-component]')) return;
    const resourceItem = event.target.closest('[data-resource-id], [data-button-component-id]');
    if (!resourceItem || event.button !== 0) return;
    resourceDrag = {
      kind: resourceItem.dataset.buttonComponentId ? 'button' : 'image',
      resourceId: resourceItem.dataset.resourceId ?? null,
      componentId: resourceItem.dataset.buttonComponentId ?? null,
      pointerId: event.pointerId,
      source: resourceItem,
      startX: event.clientX,
      startY: event.clientY,
      active: false,
      preview: null,
    };
    resourceItem.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  elements.sceneCards.addEventListener('pointerdown', (event) => {
    const nodeElement = event.target.closest('[data-node-id]');
    if (!nodeElement || event.button !== 0) return;
    closeCanvasDropdowns();
    const node = getNode(nodeElement.dataset.nodeId);
    const point = pointerToScene(event);
    canvasMove = {
      pointerId: event.pointerId,
      nodeId: node.id,
      element: nodeElement,
      offsetX: point.x - node.x,
      offsetY: point.y - node.y,
      moved: false,
    };
    nodeElement.setPointerCapture(event.pointerId);
    nodeElement.classList.add('is-moving');
    selectNode(node.id);
    event.preventDefault();
    event.stopPropagation();
  });
  document.addEventListener('pointermove', (event) => {
    if (resourceDrag && resourceDrag.pointerId === event.pointerId) {
      const distance = Math.hypot(event.clientX - resourceDrag.startX, event.clientY - resourceDrag.startY);
      if (!resourceDrag.active && distance >= 6) {
        resourceDrag.active = true;
        resourceDrag.preview = makeResourceDragPreview(resourceDrag.source);
        document.body.classList.add('is-resource-dragging');
        resourceDrag.source.classList.add('selected', 'is-dragging');
      }
      if (resourceDrag.active) {
        updateResourceDragPreview(event);
        elements.sceneFrame.classList.toggle('is-drop-target', pointerIsOverScene(event));
      }
    }
    moveCanvasNode(event);
  });
  document.addEventListener('pointerup', (event) => {
    if (resourceDrag?.pointerId === event.pointerId) {
      const shouldCreate = resourceDrag.active && pointerIsOverScene(event);
      const kind = resourceDrag.kind;
      const resourceId = resourceDrag.resourceId;
      const componentId = resourceDrag.componentId;
      const sourceItem = resourceDrag.source;
      clearResourceDrag();
      if (shouldCreate && kind === 'image') void addDroppedImage(resourceId, event, sourceItem);
      if (shouldCreate && kind === 'button') void addDroppedButton(componentId, event);
    }
    if (canvasMove?.pointerId === event.pointerId) {
      canvasMove.element.classList.remove('is-moving');
      canvasMove = null;
      clearAlignmentGuides();
    }
  });
  document.addEventListener('pointercancel', (event) => {
    if (resourceDrag?.pointerId === event.pointerId) clearResourceDrag();
    if (canvasMove?.pointerId === event.pointerId) {
      canvasMove.element.classList.remove('is-moving');
      canvasMove = null;
      clearAlignmentGuides();
    }
  });
  elements.recheckResources.addEventListener('click', () => showResourceDialog('请确认 resources.xml 与 images 文件夹；加载成功后会自动重新检查。'));
  elements.gridSelect.addEventListener('change', () => {
    canvasPreferences.setGridSize(elements.gridSelect.value);
    renderCanvasPreferences();
  });
  elements.gridMenu.addEventListener('toggle', () => {
    if (elements.gridMenu.open) elements.snapMenu.removeAttribute('open');
  });
  elements.snapMenu.addEventListener('toggle', () => {
    if (elements.snapMenu.open) elements.gridMenu.removeAttribute('open');
  });
  elements.gridOpacity.addEventListener('input', () => {
    canvasPreferences.setGridOpacity(elements.gridOpacity.value);
    renderCanvasPreferences();
  });
  elements.gridInFront.addEventListener('change', () => {
    canvasPreferences.setGridInFront(elements.gridInFront.checked);
    renderCanvasPreferences();
  });
  function updateSnapModeFromControls() {
    const mode = elements.snapGridEnabled.checked
      ? (elements.snapControlsEnabled.checked ? 'both' : 'grid')
      : (elements.snapControlsEnabled.checked ? 'controls' : 'off');
    canvasPreferences.setSnapMode(mode);
    renderCanvasPreferences();
  }
  elements.snapGridEnabled.addEventListener('change', () => {
    updateSnapModeFromControls();
  });
  elements.snapControlsEnabled.addEventListener('change', () => {
    updateSnapModeFromControls();
  });
  elements.chooseXml.addEventListener('click', () => void chooseResourcesXml());
  elements.chooseImagesDirectory.addEventListener('click', () => void chooseImagesDirectory());
  elements.reloadBoundResources.addEventListener('click', () => void checkBoundResources({ requestPermission: true }));
  elements.xmlFileInput.addEventListener('change', () => {
    const [file] = elements.xmlFileInput.files;
    if (!file) return;
    pendingBinding = { ...pendingBinding, resourcesXmlHandle: null, resourcesXmlFile: file };
    updateBindingChoices();
    if (hasPendingBinding()) void checkBoundResources({ requestPermission: true });
  });
  elements.imagesDirectoryInput.addEventListener('change', () => {
    const files = [...elements.imagesDirectoryInput.files];
    if (!files.length) return;
    const directoryName = files[0].webkitRelativePath?.split('/')[0] || 'images';
    pendingBinding = {
      ...pendingBinding,
      imagesDirectoryHandle: null,
      imagesFiles: files,
      imagesDirectoryName: directoryName,
    };
    updateBindingChoices();
    if (hasPendingBinding()) void checkBoundResources({ requestPermission: true });
  });
  elements.customImageInput.addEventListener('change', () => {
    customAssetLibrary.importFiles([...elements.customImageInput.files]);
    elements.customImageInput.value = '';
    if (elements.buttonResourcePickerDialog.open && activeButtonPickerTab === 'custom') {
      renderButtonResourcePicker();
      return;
    }
    renderCustomImageFolder();
  });
  elements.muteResourceWarning.addEventListener('click', () => {
    localStorage.setItem(warningMuteKey, '1');
    elements.resourceDialog.close();
  });
  // 编辑器预留全页右键入口；当前不显示菜单也不执行动作。
  document.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeCanvasDropdowns();
      return;
    }
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement || target?.isContentEditable) return;
    const key = event.key.toLowerCase();
    if (event.ctrlKey && !event.altKey && key === 'c') {
      if (copySelectedCanvasNode()) event.preventDefault();
      return;
    }
    if (event.ctrlKey && !event.altKey && key === 'v') {
      if (pasteCanvasNode()) event.preventDefault();
      return;
    }
    const increaseLayer = event.key === '+' || event.code === 'NumpadAdd' || (event.code === 'Equal' && event.shiftKey);
    const decreaseLayer = event.key === '-' || event.code === 'NumpadSubtract' || event.code === 'Minus';
    if (increaseLayer || decreaseLayer) {
      if (changeSelectedDrawOrder(increaseLayer ? 1 : -1)) event.preventDefault();
      return;
    }
    if (event.key !== 'Delete') return;
    if (!activeNodeId) return;
    event.preventDefault();
    deleteCanvasNode(activeNodeId);
  });
  elements.themeSwitch.addEventListener('click', () => document.body.classList.toggle('light'));
  window.addEventListener('beforeunload', () => {
    sceneImageUrls.forEach((url) => URL.revokeObjectURL(url));
    customAssetLibrary.revokeAll();
    if (activeButtonDraft) buttonComponentLibrary.discardDraft(activeButtonDraft);
    buttonComponentLibrary.revokeAll();
  });
}

function updateCanvasWorkspaceWidth() {
  const panelMinimumWidth = 500;
  const availableWidth = Math.max(0, elements.workspace.clientWidth - panelMinimumWidth);
  const availableHeight = Math.max(0, elements.workspace.clientHeight - elements.canvasToolbar.offsetHeight - 16);
  const canvasWidth = Math.floor(Math.min(availableWidth, availableHeight * (4 / 3)));
  elements.workspace.style.setProperty('--scene-workspace-width', `${canvasWidth}px`);
}

renderResourceRoot();
renderSceneNodes();
renderCanvasPreferences();
attachEvents();
selectNode(activeNodeId);
new ResizeObserver(updateCanvasWorkspaceWidth).observe(elements.workspace);
updateCanvasWorkspaceWidth();
void restoreSavedResourceBinding();
