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
  createCustomFontLibrary,
  createButtonComponentLibrary,
  createButtonChildLayerManager,
  createFontComponentLibrary,
  createTextComponentPreview,
  readSystemFontFamilies,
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
  buttonChildManager: document.querySelector('#buttonChildManager'),
  buttonChildLayers: document.querySelector('#buttonChildLayers'),
  buttonChildImageEditor: document.querySelector('#buttonChildImageEditor'),
  buttonChildImageTitle: document.querySelector('#buttonChildImageTitle'),
  buttonChildImagePreview: document.querySelector('#buttonChildImagePreview'),
  buttonChildImageFileName: document.querySelector('#buttonChildImageFileName'),
  clearButtonChildImage: document.querySelector('#clearButtonChildImage'),
  pickButtonChildImage: document.querySelector('#pickButtonChildImage'),
  buttonChildDisabledOnly: document.querySelector('#buttonChildDisabledOnly'),
  buttonChildHighlight: document.querySelector('#buttonChildHighlight'),
  buttonChildX: document.querySelector('#buttonChildX'),
  buttonChildY: document.querySelector('#buttonChildY'),
  buttonChildScaleX: document.querySelector('#buttonChildScaleX'),
  buttonChildScaleY: document.querySelector('#buttonChildScaleY'),
  buttonChildLockAspect: document.querySelector('#buttonChildLockAspect'),
  textEditorDialog: document.querySelector('#textEditorDialog'),
  textEditorTitle: document.querySelector('#textEditorTitle'),
  textComponentName: document.querySelector('#textComponentName'),
  textComponentContent: document.querySelector('#textComponentContent'),
  textFontFamily: document.querySelector('#textFontFamily'),
  textFontSize: document.querySelector('#textFontSize'),
  textFontWeight: document.querySelector('#textFontWeight'),
  textFontItalic: document.querySelector('#textFontItalic'),
  textAlign: document.querySelector('#textAlign'),
  textColor: document.querySelector('#textColor'),
  textStrokeEnabled: document.querySelector('#textStrokeEnabled'),
  textStrokeColor: document.querySelector('#textStrokeColor'),
  textStrokeWidth: document.querySelector('#textStrokeWidth'),
  textStrokeFields: document.querySelector('#textStrokeFields'),
  textShadowEnabled: document.querySelector('#textShadowEnabled'),
  textShadowColor: document.querySelector('#textShadowColor'),
  textShadowX: document.querySelector('#textShadowX'),
  textShadowY: document.querySelector('#textShadowY'),
  textShadowBlur: document.querySelector('#textShadowBlur'),
  textShadowFields: document.querySelector('#textShadowFields'),
  textPreviewValue: document.querySelector('#textPreviewValue'),
  readSystemFonts: document.querySelector('#readSystemFonts'),
  loadCustomFont: document.querySelector('#loadCustomFont'),
  customFontInput: document.querySelector('#customFontInput'),
  createFontComponent: document.querySelector('#createFontComponent'),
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
  actionValue: document.querySelector('#actionValue'),
  buttonNodeProperties: document.querySelector('#buttonNodeProperties'),
  buttonComponentReference: document.querySelector('#buttonComponentReference'),
  buttonNodeDisabled: document.querySelector('#buttonNodeDisabled'),
  buttonLiveCanvas: document.querySelector('#buttonLiveCanvas'),
  buttonLiveControl: document.querySelector('#buttonLiveControl'),
  buttonLiveChildren: document.querySelector('#buttonLiveChildren'),
  buttonPreviewDisabled: document.querySelector('#buttonPreviewDisabled'),
  buttonDeleteDialog: document.querySelector('#buttonDeleteDialog'),
  buttonDeleteTitle: document.querySelector('#buttonDeleteTitle'),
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
// 子控件图层仅在按钮控件编辑会话内管理，保存到按钮资源草稿而不触碰 Scenes JSON。
const buttonChildLayerManager = createButtonChildLayerManager();
const fontComponentLibrary = createFontComponentLibrary();
const customFontLibrary = createCustomFontLibrary();
const textComponentPreview = createTextComponentPreview({
  canvas: document.querySelector('.text-preview-canvas'),
  preview: elements.textPreviewValue,
  content: elements.textComponentContent,
  fontFamily: elements.textFontFamily,
  fontSize: elements.textFontSize,
  fontWeight: elements.textFontWeight,
  italic: elements.textFontItalic,
  textAlign: elements.textAlign,
  textColor: elements.textColor,
  strokeEnabled: elements.textStrokeEnabled,
  strokeColor: elements.textStrokeColor,
  strokeWidth: elements.textStrokeWidth,
  strokeFields: elements.textStrokeFields,
  shadowEnabled: elements.textShadowEnabled,
  shadowColor: elements.textShadowColor,
  shadowX: elements.textShadowX,
  shadowY: elements.textShadowY,
  shadowBlur: elements.textShadowBlur,
  shadowFields: elements.textShadowFields,
});
let activeButtonDraft = null;
let activeButtonPickerState = null;
let activeButtonChildImageId = null;
let activeButtonPickerTab = 'native';
// 仅用于按钮控件制作器预览的两种拖动会话，不会影响场景画布的拖动逻辑。
let buttonChildLayerDragId = null;
let buttonChildCanvasDrag = null;
// 子控件管理时默认关闭按钮状态交互；只有列表中选中主节点才允许预览按钮响应鼠标。
let buttonPreviewMainNodeInteractive = false;
let buttonPickerRenderVersion = 0;
const buttonPickerObjectUrls = new Set();
let buttonPreviewInteraction = 'default';
let editingButtonComponentId = null;
let pendingButtonDeleteId = null;
let editingFontComponentId = null;
let pendingFontDeleteId = null;
let systemFontReadAttempted = false;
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
  elements.assetList.classList.remove('is-external-drop-target');
  const isIconView = resourceViewMode === 'icons';
  elements.assetList.classList.toggle('icon-view', isIconView);
  elements.assetList.innerHTML = isIconView
    ? '<button class="import-custom-image is-icon-only" type="button" data-import-custom-image aria-label="导入自定义贴图" title="导入自定义贴图">＋</button>'
    : '<button class="import-custom-image" type="button" data-import-custom-image>＋ 导入自定义贴图</button>';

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
  buttonChildLayerManager.reset(activeButtonDraft);
  closeButtonChildManager();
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

function openButtonChildManager() {
  if (!activeButtonDraft) return;
  // 打开管理器本身不等于选中任何子控件，也不能自动触发预览高亮。
  activeButtonChildImageId = null;
  buttonPreviewMainNodeInteractive = false;
  buttonPreviewInteraction = 'default';
  buttonChildLayerManager.clearSelection();
  elements.buttonChildHighlight.checked = false;
  setButtonChildHighlightVisible(false);
  renderButtonChildLayerManager();
  renderButtonLivePreview();
  elements.buttonChildManager.hidden = false;
}

function closeButtonChildManager() {
  if (elements.buttonChildManager) elements.buttonChildManager.hidden = true;
}

function openButtonChildImageEditor(childId, { pickImage = false } = {}) {
  const child = buttonChildLayerManager.list().find((layer) => layer.id === childId && layer.type === '贴图');
  if (!child) return;
  activeButtonChildImageId = child.id;
  buttonPreviewMainNodeInteractive = false;
  setButtonChildHighlightVisible(true);
  buttonChildLayerManager.select(child.id);
  closeButtonChildManager();
  renderButtonChildImageEditor();
  elements.buttonChildImageEditor.hidden = false;
  if (pickImage) openButtonChildImagePicker();
}

function closeButtonChildImageEditor() {
  elements.buttonChildHighlight.checked = false;
  activeButtonChildImageId = null;
  buttonPreviewMainNodeInteractive = false;
  setButtonChildHighlightVisible(false);
  elements.buttonChildImageEditor.hidden = true;
  renderButtonLivePreview();
  openButtonChildManager();
}

function getActiveButtonChildImage() {
  return buttonChildLayerManager.list().find((layer) => layer.id === activeButtonChildImageId && layer.type === '贴图') ?? null;
}

function setButtonChildHighlightVisible(visible) {
  elements.buttonChildHighlight.closest('.button-preview-highlight').hidden = !visible;
}

function renderButtonChildImageEditor() {
  const child = getActiveButtonChildImage();
  if (!child) return;
  elements.buttonChildImageTitle.textContent = `编辑${child.name}`;
  elements.buttonChildImagePreview.replaceChildren();
  if (child.image?.objectUrl) {
    const image = document.createElement('img');
    image.src = child.image.objectUrl;
    image.alt = child.image.name;
    elements.buttonChildImagePreview.append(image);
    elements.buttonChildImageFileName.textContent = child.image.name;
    elements.buttonChildImageFileName.title = child.image.name;
  } else {
    elements.buttonChildImagePreview.append(Object.assign(document.createElement('span'), { className: 'button-state-placeholder', textContent: '▧' }));
    elements.buttonChildImageFileName.textContent = '尚未选择贴图';
    elements.buttonChildImageFileName.title = '';
  }
  elements.clearButtonChildImage.disabled = !child.image;
  elements.buttonChildDisabledOnly.checked = Boolean(child.disabledOnly);
  elements.buttonChildX.value = String(child.x ?? 0);
  elements.buttonChildY.value = String(child.y ?? 0);
  elements.buttonChildScaleX.value = String(child.scaleX ?? 1);
  elements.buttonChildScaleY.value = String(child.scaleY ?? 1);
  renderButtonLivePreview();
}

function openButtonChildImagePicker() {
  if (!getActiveButtonChildImage()) return;
  activeButtonPickerState = null;
  activeButtonPickerTab = boundResources ? 'native' : 'custom';
  document.querySelector('#buttonResourcePickerTitle').textContent = '选择贴图子控件贴图';
  elements.buttonResourcePickerState.textContent = '为贴图子控件选择资源区贴图';
  elements.buttonResourcePickerSearch.value = '';
  renderButtonResourcePicker();
  if (!elements.buttonResourcePickerDialog.open) elements.buttonResourcePickerDialog.showModal();
}

function renderButtonChildLayerManager() {
  if (!elements.buttonChildLayers) return;
  const selected = buttonChildLayerManager.getSelected();
  const fragment = document.createDocumentFragment();
  // 列表从最上层到最底层显示，按钮节点恒为最底层且不可删除。
  buttonChildLayerManager.list().slice().reverse().forEach((layer) => {
    const row = document.createElement('div');
    row.className = `button-child-layer-row${layer.id === selected?.id ? ' is-selected' : ''}${layer.locked ? ' is-locked' : ''}`;
    row.dataset.buttonChildLayerId = layer.id;
    // 主节点只锁定删除，仍可和子控件一起调整前后图层。
    row.draggable = true;
    const select = document.createElement('button');
    select.type = 'button';
    select.className = 'button-child-layer-select';
    select.dataset.buttonChildLayerId = layer.id;
    select.setAttribute('role', 'option');
    select.setAttribute('aria-selected', String(layer.id === selected?.id));
    const icon = document.createElement('span');
    icon.className = 'button-child-layer-icon';
    icon.setAttribute('aria-hidden', 'true');
    const thumbnail = layer.locked ? activeButtonDraft?.images.default : layer.image;
    if (thumbnail?.objectUrl) {
      const image = document.createElement('img');
      image.src = thumbnail.objectUrl;
      image.alt = '';
      icon.append(image);
    } else {
      icon.textContent = layer.type === '文字' ? 'T' : layer.type === '贴图' ? '▧' : '▣';
    }
    const summary = document.createElement('span');
    const name = document.createElement('b');
    name.textContent = layer.name;
    const type = document.createElement('small');
    type.textContent = layer.locked ? '' : layer.type;
    summary.append(name, type);
    select.append(icon, summary);
    if (layer.locked) {
      const lock = document.createElement('span');
      lock.className = 'button-child-layer-lock';
      lock.title = '主节点不可删除';
      lock.textContent = '🔒';
      select.append(lock);
    }
    row.append(select);
    if (!layer.locked) {
      const actions = document.createElement('span');
      actions.className = 'button-child-layer-actions';
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.dataset.editButtonChild = layer.id;
      edit.textContent = '编辑';
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'is-delete';
      remove.dataset.deleteButtonChild = layer.id;
      remove.textContent = '删除';
      actions.append(edit, remove);
      row.append(actions);
    }
    fragment.append(row);
  });
  elements.buttonChildLayers.replaceChildren(fragment);
}

function changeButtonChildLayerOrder(direction) {
  if (!buttonChildLayerManager.moveSelected(direction)) return false;
  renderButtonChildLayerManager();
  return true;
}

function deleteSelectedButtonChild() {
  if (!buttonChildLayerManager.removeSelected()) return false;
  renderButtonChildLayerManager();
  return true;
}

function updateButtonChildGeometryFromInputs(changedField = null) {
  const child = getActiveButtonChildImage();
  if (!child) return;
  let scaleX = Number(elements.buttonChildScaleX.value);
  let scaleY = Number(elements.buttonChildScaleY.value);
  if (!Number.isFinite(scaleX) || scaleX <= 0) scaleX = child.scaleX ?? 1;
  if (!Number.isFinite(scaleY) || scaleY <= 0) scaleY = child.scaleY ?? 1;
  // 默认锁定比例；用户取消勾选后才允许横纵方向独立缩放。
  if (elements.buttonChildLockAspect.checked) {
    if (changedField === 'scaleX') {
      const ratio = (child.scaleY ?? 1) / Math.max(.01, child.scaleX ?? 1);
      scaleY = Math.round(scaleX * ratio * 100) / 100;
      elements.buttonChildScaleY.value = String(scaleY);
    } else if (changedField === 'scaleY') {
      const ratio = (child.scaleX ?? 1) / Math.max(.01, child.scaleY ?? 1);
      scaleX = Math.round(scaleY * ratio * 100) / 100;
      elements.buttonChildScaleX.value = String(scaleX);
    }
  }
  const updated = buttonChildLayerManager.setGeometry(child.id, {
    x: elements.buttonChildX.value,
    y: elements.buttonChildY.value,
    scaleX,
    scaleY,
  });
  if (!updated) return;
  renderButtonLivePreview();
}

function beginButtonChildCanvasDrag(event) {
  // 图层可能被主节点或其他子控件遮住。只要列表中已选中一个贴图，
  // 在预览画布任意位置拖拽都应移动该贴图，不能依赖鼠标先点到它本身。
  if (event.button !== 0 || !activeButtonChildImageId || buttonPreviewMainNodeInteractive) return;
  const image = [...elements.buttonLiveChildren.querySelectorAll('[data-button-child-image-id]')]
    .find((entry) => entry.dataset.buttonChildImageId === activeButtonChildImageId);
  if (!image) return;
  const child = getActiveButtonChildImage();
  if (!child) return;
  buttonChildCanvasDrag = {
    childId: child.id,
    image,
    pointerId: event.pointerId,
    startClientX: event.clientX,
    startClientY: event.clientY,
    startX: Number(child.x ?? 0),
    startY: Number(child.y ?? 0),
  };
  image.setPointerCapture?.(event.pointerId);
  image.classList.add('is-moving');
  event.preventDefault();
  event.stopPropagation();
}

function moveButtonChildCanvasDrag(event) {
  const dragging = buttonChildCanvasDrag;
  if (!dragging || event.pointerId !== dragging.pointerId) return;
  const x = Math.round(dragging.startX + event.clientX - dragging.startClientX);
  const y = Math.round(dragging.startY + event.clientY - dragging.startClientY);
  buttonChildLayerManager.setGeometry(dragging.childId, { x, y });
  dragging.image.style.left = `${x}px`;
  dragging.image.style.top = `${y}px`;
  elements.buttonChildX.value = String(x);
  elements.buttonChildY.value = String(y);
  event.preventDefault();
}

function finishButtonChildCanvasDrag(event) {
  const dragging = buttonChildCanvasDrag;
  if (!dragging || (event.pointerId !== undefined && event.pointerId !== dragging.pointerId)) return;
  dragging.image.releasePointerCapture?.(dragging.pointerId);
  buttonChildCanvasDrag = null;
  renderButtonLivePreview();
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
  const highlightedChildId = !elements.buttonChildHighlight.checked ? null : activeButtonChildImageId;
  const baseLayerOrder = Math.max(1, buttonChildLayerManager.list().findIndex((layer) => layer.id === 'button-base') + 1);
  // 编辑子控件时仍允许在“禁用状态”预览里拖动它；状态切换逻辑继续由复选框锁定。
  // 管理子控件时不能禁用原生 button，否则子贴图也会失去 pointer 事件，无法拖动。
  const editingChildren = !elements.buttonChildManager.hidden || !elements.buttonChildImageEditor.hidden;
  elements.buttonLiveControl.disabled = elements.buttonPreviewDisabled.checked && !editingChildren;
  elements.buttonLiveControl.classList.toggle('is-dimmed', Boolean(highlightedChildId));
  // 子控件容器放在主按钮节点内，坐标从主按钮左上角开始计算。
  elements.buttonLiveControl.replaceChildren();
  if (!image) {
    const placeholder = document.createElement('span');
    placeholder.className = 'button-state-placeholder';
    placeholder.textContent = '▧';
    elements.buttonLiveControl.append(placeholder, elements.buttonLiveChildren);
    renderButtonLiveChildren(highlightedChildId);
    return;
  }
  const previewImage = document.createElement('img');
  previewImage.src = image.objectUrl;
  previewImage.alt = `${state} 状态预览`;
  previewImage.style.position = 'relative';
  previewImage.style.zIndex = String(baseLayerOrder);
  elements.buttonLiveControl.append(previewImage, elements.buttonLiveChildren);
  renderButtonLiveChildren(highlightedChildId);
}

function renderButtonLiveChildren(highlightedChildId) {
  if (!elements.buttonLiveChildren) return;
  const isDisabled = elements.buttonPreviewDisabled.checked;
  const fragment = document.createDocumentFragment();
  // z-index 必须取自完整层栈。不能先筛掉主节点再重新编号，否则主节点移动后会与子控件错层。
  buttonChildLayerManager.list().forEach((layer, index) => {
      if (layer.locked || layer.type !== '贴图' || !layer.image?.objectUrl) return;
      if (layer.disabledOnly && !isDisabled) return;
      const image = document.createElement('img');
      image.className = `button-live-child-image${highlightedChildId && highlightedChildId !== layer.id ? ' is-dimmed' : ''}${highlightedChildId === layer.id ? ' is-highlighted' : ''}`;
      image.src = layer.image.objectUrl;
      image.alt = '';
      image.dataset.buttonChildImageId = layer.id;
      image.style.zIndex = String(index + 1);
      image.style.left = `${layer.x ?? 0}px`;
      image.style.top = `${layer.y ?? 0}px`;
      image.style.transformOrigin = 'top left';
      image.style.transform = `scale(${layer.scaleX ?? 1}, ${layer.scaleY ?? 1})`;
      fragment.append(image);
    });
  elements.buttonLiveChildren.replaceChildren(fragment);
}

function isButtonPreviewInteractionEnabled() {
  // 普通按钮编辑页照常预览状态；子控件管理/编辑页只有主节点被明确选中才允许互动。
  const editingChildren = !elements.buttonChildManager.hidden || !elements.buttonChildImageEditor.hidden;
  return !editingChildren || buttonPreviewMainNodeInteractive;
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
  activeButtonChildImageId = null;
  document.querySelector('#buttonResourcePickerTitle').textContent = '选择按钮状态贴图';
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
  if (!elements.buttonResourcePickerDialog.open && !activeButtonPickerState && !activeButtonChildImageId) return;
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
  if (!activeButtonDraft || !source) return;
  if (activeButtonChildImageId) {
    const child = buttonChildLayerManager.setImage(activeButtonChildImageId, source);
    if (!child) return;
    if (child.image?.ownsObjectUrl) buttonPickerObjectUrls.delete(child.image.objectUrl);
    elements.buttonResourcePickerDialog.close();
    renderButtonChildImageEditor();
    return;
  }
  if (!activeButtonPickerState) return;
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
  pendingFontDeleteId = null;
  elements.buttonDeleteTitle.textContent = '删除按钮控件？';
  elements.buttonDeleteMessage.textContent = `确定删除“${component.name}”吗？删除后将无法继续编辑此按钮控件。`;
  if (!elements.buttonDeleteDialog.open) elements.buttonDeleteDialog.showModal();
}

function confirmDeleteButtonComponent() {
  if (!pendingButtonDeleteId && !pendingFontDeleteId) return;
  if (pendingButtonDeleteId) buttonComponentLibrary.remove(pendingButtonDeleteId);
  if (pendingFontDeleteId) fontComponentLibrary.remove(pendingFontDeleteId);
  pendingButtonDeleteId = null;
  pendingFontDeleteId = null;
  elements.buttonDeleteDialog.close();
  if (activeResourceFolder === 'button') renderButtonFolder();
  if (activeResourceFolder === 'text') renderTextFolder();
  renderSceneNodes();
  selectNode(activeNodeId);
}

function renderTextFolder() {
  activeResourceFolder = 'text';
  setResourceBindingVisibility(false);
  renderAssetTitle('text');
  elements.assetList.classList.remove('icon-view');
  elements.assetList.innerHTML = '<button class="import-custom-image" type="button" data-component-placeholder="文字">＋ 新增字体控件</button>';

  const components = fontComponentLibrary.list();
  if (!components.length) {
    const empty = document.createElement('div');
    empty.className = 'button-resource-empty';
    empty.textContent = '创建的字体控件会显示在这里';
    elements.assetList.append(empty);
    return;
  }
  components.forEach((component) => elements.assetList.append(createFontResourceItem(component)));
}

function createFontResourceItem(component) {
  const item = document.createElement('div');
  item.className = 'button-resource-item font-resource-item';
  item.dataset.fontComponentId = component.id;
  item.tabIndex = 0;
  item.setAttribute('aria-label', `${component.name}，字体控件资源`);

  const preview = document.createElement('span');
  preview.className = 'font-resource-preview';
  preview.textContent = 'T';
  preview.style.fontFamily = component.style.family;
  preview.style.fontWeight = component.style.weight;
  preview.style.fontStyle = component.style.italic ? 'italic' : 'normal';
  preview.style.color = component.style.color;

  const description = document.createElement('span');
  description.className = 'button-resource-description';
  const title = document.createElement('b');
  title.textContent = component.name;
  const subtitle = document.createElement('small');
  subtitle.textContent = `${component.style.family} · ${component.style.size}px`;
  description.append(title, subtitle);
  const actions = document.createElement('span');
  actions.className = 'button-resource-actions';
  const edit = document.createElement('button');
  edit.type = 'button';
  edit.dataset.editFontComponent = component.id;
  edit.textContent = '编辑';
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'is-delete';
  remove.dataset.deleteFontComponent = component.id;
  remove.textContent = '删除';
  actions.append(edit, remove);
  const main = document.createElement('div');
  main.className = 'button-resource-main';
  main.append(preview, description, actions);
  item.append(main);
  return item;
}

function isImageFile(file) {
  if (!file) return false;
  if (file.type?.startsWith('image/')) return true;
  return /\.(?:apng|avif|bmp|gif|jpe?g|png|svg|webp)$/i.test(file.name ?? '');
}

function hasExternalFiles(dataTransfer) {
  return Boolean(dataTransfer?.types && [...dataTransfer.types].includes('Files'));
}

function importCustomImageFiles(files) {
  const imageFiles = [...files].filter(isImageFile);
  if (!imageFiles.length) return false;
  customAssetLibrary.importFiles(imageFiles);
  if (elements.buttonResourcePickerDialog.open && activeButtonPickerTab === 'custom') renderButtonResourcePicker();
  if (activeResourceFolder === 'custom') renderCustomImageFolder();
  else if (activeResourceFolder === 'images') renderImageFolder();
  else if (activeResourceFolder === 'root') renderResourceRoot();
  return true;
}

function currentFontComponentDefinition() {
  return {
    name: elements.textComponentName.value,
    text: elements.textComponentContent.value,
    style: {
      family: elements.textFontFamily.value,
      fontResourceId: elements.textFontFamily.selectedOptions[0]?.dataset.fontResourceId ?? null,
      size: elements.textFontSize.value,
      weight: elements.textFontWeight.value,
      italic: elements.textFontItalic.checked,
      align: elements.textAlign.value,
      color: elements.textColor.value,
      strokeEnabled: elements.textStrokeEnabled.checked,
      strokeColor: elements.textStrokeColor.value,
      strokeWidth: elements.textStrokeWidth.value,
      shadowEnabled: elements.textShadowEnabled.checked,
      shadowColor: elements.textShadowColor.value,
      shadowX: elements.textShadowX.value,
      shadowY: elements.textShadowY.value,
      shadowBlur: elements.textShadowBlur.value,
    },
  };
}

function replaceFontFamilyOptions(families) {
  const selected = elements.textFontFamily.value;
  elements.textFontFamily.replaceChildren();
  families.forEach((entry) => {
    const family = typeof entry === 'string' ? entry : entry.family;
    const option = document.createElement('option');
    option.value = family;
    option.textContent = typeof entry === 'string' ? family : entry.label;
    elements.textFontFamily.append(option);
  });
  customFontLibrary.list().forEach((font) => {
    const option = document.createElement('option');
    option.value = font.family;
    option.textContent = `自定义 · ${font.name}`;
    option.dataset.fontResourceId = font.id;
    elements.textFontFamily.append(option);
  });
  elements.textFontFamily.value = [...elements.textFontFamily.options].some((option) => option.value === selected) ? selected : elements.textFontFamily.options[0]?.value ?? '';
  textComponentPreview.render();
}

function appendCustomFontOption(font) {
  const option = document.createElement('option');
  option.value = font.family;
  option.textContent = `自定义 · ${font.name}`;
  option.dataset.fontResourceId = font.id;
  option.selected = true;
  elements.textFontFamily.append(option);
  textComponentPreview.render();
}

async function loadCustomFontFile(file) {
  elements.loadCustomFont.disabled = true;
  elements.loadCustomFont.textContent = '加载中…';
  try {
    const font = await customFontLibrary.addFile(file);
    if (!font) return;
    appendCustomFontOption(font);
    elements.loadCustomFont.textContent = `已加载 ${customFontLibrary.list().length}`;
    elements.loadCustomFont.title = `${font.name} 已加入字体下拉框`;
  } catch {
    elements.loadCustomFont.textContent = '字体加载失败';
    elements.loadCustomFont.title = '请确认字体文件格式正确且浏览器允许加载';
  } finally {
    elements.loadCustomFont.disabled = false;
  }
}

async function loadSystemFontFamilies() {
  elements.readSystemFonts.disabled = true;
  elements.readSystemFonts.textContent = '读取中…';
  const { families, source } = await readSystemFontFamilies();
  replaceFontFamilyOptions(families);
  elements.readSystemFonts.textContent = source === 'system' ? `系统字体 ${families.length}` : '常见字体列表';
  elements.readSystemFonts.title = source === 'system' ? '已读取浏览器允许访问的系统字体' : '浏览器未授予系统字体访问权限，正在显示常见字体';
  elements.readSystemFonts.disabled = false;
  systemFontReadAttempted = true;
}

function setTextEditorValues(component) {
  const { style } = component;
  const hasFamily = [...elements.textFontFamily.options].some((option) => option.value === style.family);
  if (!hasFamily) {
    const option = document.createElement('option');
    option.value = style.family;
    option.textContent = style.family;
    option.dataset.fontResourceId = style.fontResourceId ?? '';
    elements.textFontFamily.append(option);
  }
  elements.textComponentName.value = component.name;
  elements.textComponentContent.value = component.text;
  elements.textFontFamily.value = style.family;
  elements.textFontSize.value = style.size;
  elements.textFontWeight.value = style.weight;
  elements.textFontItalic.checked = style.italic;
  elements.textAlign.value = style.align;
  elements.textColor.value = style.color;
  elements.textStrokeEnabled.checked = style.strokeEnabled;
  elements.textStrokeColor.value = style.strokeColor;
  elements.textStrokeWidth.value = style.strokeWidth;
  elements.textShadowEnabled.checked = style.shadowEnabled;
  elements.textShadowColor.value = style.shadowColor;
  elements.textShadowX.value = style.shadowX;
  elements.textShadowY.value = style.shadowY;
  elements.textShadowBlur.value = style.shadowBlur;
}

function resetTextEditorValues() {
  elements.textComponentName.value = `文字控件 ${fontComponentLibrary.list().length + 1}`;
  elements.textComponentContent.value = '示例文字';
  elements.textFontFamily.value = 'Microsoft YaHei';
  elements.textFontSize.value = 36;
  elements.textFontWeight.value = '700';
  elements.textFontItalic.checked = false;
  elements.textAlign.value = 'center';
  elements.textColor.value = '#ffffff';
  elements.textStrokeEnabled.checked = false;
  elements.textStrokeColor.value = '#111827';
  elements.textStrokeWidth.value = 2;
  elements.textShadowEnabled.checked = false;
  elements.textShadowColor.value = '#000000';
  elements.textShadowX.value = 2;
  elements.textShadowY.value = 2;
  elements.textShadowBlur.value = 0;
}

// 新建与编辑共用同一文字制作器；只在确认保存后写回左侧资源模板。
function openTextEditorDialog(componentId = null) {
  const component = componentId ? fontComponentLibrary.get(componentId) : null;
  if (componentId && !component) return;
  editingFontComponentId = component?.id ?? null;
  if (component) setTextEditorValues(component);
  else resetTextEditorValues();
  elements.textEditorTitle.textContent = component ? '编辑字体控件' : '新建字体控件';
  elements.createFontComponent.textContent = component ? '保存修改' : '创建字体控件';
  elements.createFontComponent.disabled = false;
  textComponentPreview.render();
  if (!elements.textEditorDialog.open) elements.textEditorDialog.showModal();
}

function createFontComponentFromEditor() {
  const definition = currentFontComponentDefinition();
  const component = editingFontComponentId
    ? fontComponentLibrary.update(editingFontComponentId, definition)
    : fontComponentLibrary.add(definition);
  if (!component) return null;
  editingFontComponentId = null;
  elements.textEditorDialog.close();
  if (activeResourceFolder === 'text') renderTextFolder();
  return component;
}

function requestDeleteFontComponent(componentId) {
  const component = fontComponentLibrary.get(componentId);
  if (!component) return;
  pendingButtonDeleteId = null;
  pendingFontDeleteId = component.id;
  elements.buttonDeleteTitle.textContent = '删除字体控件？';
  elements.buttonDeleteMessage.textContent = `确定删除“${component.name}”吗？删除后将无法继续编辑此字体控件。画布中已拖入的文字节点会保留自己的独立配置。`;
  if (!elements.buttonDeleteDialog.open) elements.buttonDeleteDialog.showModal();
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
      <span class="asset-thumb component-font">T</span><span><b>文字</b><small>${fontComponentLibrary.list().length} 个控件</small></span>
    </button>
  `;
}

function renderSceneNodes() {
  elements.sceneCards.innerHTML = sceneState.nodes.map((node) => `
    <button class="scene-card ${node.type === '图片' ? 'scene-image-node' : ''} ${node.type === '按钮' ? 'scene-button-node' : ''} ${node.type === '文字' ? 'scene-font-node' : ''}" type="button" aria-label="${node.name}" data-node-id="${node.id}" style="z-index:${sceneState.getLayerIndex(node.id) + 1};left:${node.x / 8}%;top:${node.y / 6}%;width:${node.width / 8}%;height:${node.height / 6}%;">
      ${renderNodeArtwork(node)}
    </button>
  `).join('');
  // 按钮本体在主画布中会随画布比例缩放，子贴图也必须基于同一按钮坐标系换算。
  syncSceneButtonChildGeometry();
  renderLayerList();
}

// [DIY停用-图层列表旧版] 保留原先单层列表渲染方式；当前改为文件夹与图层树形视觉结构。
/*
function renderLayerList() {
  elements.layerList.innerHTML = [...sceneState.nodes].sort((a, b) => b.drawOrder - a.drawOrder).map((node) => `
    <button class="layer-row" type="button" data-node-id="${node.id}"><span>${node.type === '图片' ? '▧' : (node.type === '文字' ? 'T' : '▣')}</span>${node.name}<small>${node.type}</small></button>
  `).join('');
}

*/

// [DIY新增-PS风格图层树] 仅调整图层面板的视觉层级；文件夹目前是静态分组，不新增分组编辑功能。
function renderLayerList() {
  const nodes = [...sceneState.nodes].reverse();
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
      thumbnail.textContent = node.type === '图片' ? '▧' : (node.type === '文字' ? 'T' : '▣');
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
  const component = node.buttonComponent ?? buttonComponentLibrary.get(node.componentId);
  if (!component) return null;
  const state = node.disabled ? 'disabled' : interaction;
  return component.images[state] ?? component.images.default ?? null;
}

function getButtonNodeComponent(node) {
  if (node?.type !== '按钮') return null;
  return node.buttonComponent ?? buttonComponentLibrary.get(node.componentId);
}

// 按钮节点在画布上按控件内部图层合成：主贴图与所有可见子贴图都保留。
function renderButtonNodeArtwork(node) {
  const component = getButtonNodeComponent(node);
  const mainImage = getButtonNodeImage(node);
  if (!component || !mainImage) return '<span class="ddimage-unavailable">按钮控件<small>默认状态贴图不可用</small></span>';

  // baseWidth/baseHeight 是按钮控件首次拖入时的原始尺寸。旧节点没有此数据时，
  // 节点当前尺寸正好就是当时默认贴图尺寸，可作为兼容回退。
  const baseWidth = Math.max(1, Number(component.baseWidth) || Number(node.width) || 1);
  const baseHeight = Math.max(1, Number(component.baseHeight) || Number(node.height) || 1);

  const children = (component.children ?? [])
    .filter((child) => child?.type === '贴图' && child.image?.objectUrl)
    .filter((child) => !child.disabledOnly || node.disabled);
  const requestedBaseIndex = Number(component.baseLayerIndex);
  const baseIndex = Number.isInteger(requestedBaseIndex)
    ? Math.max(0, Math.min(children.length, requestedBaseIndex))
    : 0;
  const layers = [...children];
  layers.splice(baseIndex, 0, { id: 'button-base', image: mainImage, base: true });

  const artwork = layers.map((layer, index) => {
    if (layer.base) {
      return `<img class="scene-button-layer scene-button-image" style="z-index:${index + 1}" src="${escapeHtml(layer.image.objectUrl)}" alt="${escapeHtml(node.name)}" />`;
    }
    const x = Number.isFinite(Number(layer.x)) ? Math.round(Number(layer.x)) : 0;
    const y = Number.isFinite(Number(layer.y)) ? Math.round(Number(layer.y)) : 0;
    const scaleX = Math.max(.01, Number.isFinite(Number(layer.scaleX)) ? Number(layer.scaleX) : 1);
    const scaleY = Math.max(.01, Number.isFinite(Number(layer.scaleY)) ? Number(layer.scaleY) : 1);
    return `<img class="scene-button-layer scene-button-child-image" data-button-child-scale-x="${scaleX}" data-button-child-scale-y="${scaleY}" style="z-index:${index + 1};left:${(x / baseWidth) * 100}%;top:${(y / baseHeight) * 100}%" src="${escapeHtml(layer.image.objectUrl)}" alt="" />`;
  }).join('');

  return `<span class="scene-button-composite">${artwork}</span>`;
}

// 场景画布的 CSS 尺寸和图片原始像素并不相同。图片完成加载后，把子贴图的原始尺寸
// 换算为相对按钮本体的百分比，保证拖入画布后的合成效果与按钮编辑器一致。
function syncSceneButtonChildGeometry() {
  elements.sceneCards.querySelectorAll('.scene-button-node').forEach((card) => {
    const node = getNode(card.dataset.nodeId);
    const component = getButtonNodeComponent(node);
    if (!node || !component) return;
    const baseWidth = Math.max(1, Number(component.baseWidth) || Number(node.width) || 1);
    const baseHeight = Math.max(1, Number(component.baseHeight) || Number(node.height) || 1);
    card.querySelectorAll('.scene-button-child-image').forEach((image) => {
      const applySize = () => {
        if (!image.naturalWidth || !image.naturalHeight) return;
        const scaleX = Math.max(.01, Number(image.dataset.buttonChildScaleX) || 1);
        const scaleY = Math.max(.01, Number(image.dataset.buttonChildScaleY) || 1);
        image.style.width = `${(image.naturalWidth * scaleX / baseWidth) * 100}%`;
        image.style.height = `${(image.naturalHeight * scaleY / baseHeight) * 100}%`;
      };
      if (image.complete) applySize();
      else image.addEventListener('load', applySize, { once: true });
    });
  });
}

function getFontNodeComponent(node) {
  if (node?.type !== '文字') return null;
  return node.fontComponent ?? fontComponentLibrary.get(node.fontComponentId);
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]);
}

function createFontOutlineShadows(color, width) {
  const radius = Math.max(0, Number(width) || 0);
  if (radius <= 0) return [];

  const steps = Math.max(16, Math.ceil(radius * 12));
  return Array.from({ length: steps }, (_, index) => {
    const angle = (Math.PI * 2 * index) / steps;
    const x = (Math.cos(angle) * radius).toFixed(2);
    const y = (Math.sin(angle) * radius).toFixed(2);
    return `${x}px ${y}px 0 ${color}`;
  });
}

function getFontTextEffects(style) {
  const effects = style.strokeEnabled
    ? createFontOutlineShadows(style.strokeColor, style.strokeWidth)
    : [];
  if (style.shadowEnabled) {
    effects.push(`${style.shadowX}px ${style.shadowY}px ${style.shadowBlur}px ${style.shadowColor}`);
  }
  return effects.join(', ') || 'none';
}

function renderFontNodeArtwork(node) {
  const component = getFontNodeComponent(node);
  if (!component) return '<span class="ddimage-unavailable">字体控件<small>资源不可用</small></span>';
  const { style } = component;
  const family = String(style.family).replace(/["\\]/g, '\\$&');
  return `<span class="scene-font-text" style="font-family:'${family}';font-size:${style.size}px;font-weight:${style.weight};font-style:${style.italic ? 'italic' : 'normal'};text-align:${style.align};color:${style.color};-webkit-text-stroke:0 transparent;text-shadow:${getFontTextEffects(style)};">${escapeHtml(component.text)}</span>`;
}

function renderNodeArtwork(node) {
  if (node.type === '按钮') {
    return renderButtonNodeArtwork(node);
  }
  if (node.type === '文字') return renderFontNodeArtwork(node);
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
    if (node.type !== '图片') return;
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
    const component = node.buttonComponent ?? buttonComponentLibrary.get(node.componentId);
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

  if (node.type === '文字') {
    const component = getFontNodeComponent(node);
    elements.ddImageName.textContent = component?.name ?? '未找到字体控件';
    elements.ddImageInfo.textContent = component ? `${component.style.family} · ${component.style.size}px · 独立节点配置` : '字体控件资源不可用';
    const preview = document.createElement('span');
    preview.className = 'scene-font-text inspector-font-preview';
    if (component) {
      preview.textContent = component.text;
      preview.style.fontFamily = component.style.family;
      preview.style.fontSize = `${component.style.size}px`;
      preview.style.fontWeight = component.style.weight;
      preview.style.fontStyle = component.style.italic ? 'italic' : 'normal';
      preview.style.color = component.style.color;
      preview.style.webkitTextStroke = '0 transparent';
      preview.style.textShadow = getFontTextEffects(component.style);
    }
    elements.ddImagePreview.replaceChildren(preview);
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
  const component = node.buttonComponent ?? buttonComponentLibrary.get(node.componentId);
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
    // 节点保存一份带原始基准尺寸的快照，之后即使在画布中缩放也能同步缩放子控件。
    componentSnapshot: { ...component, baseWidth: dimensions.width, baseHeight: dimensions.height },
    x: position.x,
    y: position.y,
    width: dimensions.width,
    height: dimensions.height,
  });
  renderSceneNodes();
  selectNode(node.id);
}

function measureFontComponent(component) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  const { style } = component;
  context.font = `${style.italic ? 'italic ' : ''}${style.weight} ${style.size}px "${style.family}"`;
  const metrics = context.measureText(component.text);
  const textHeight = Math.max(style.size, (metrics.actualBoundingBoxAscent || style.size) + (metrics.actualBoundingBoxDescent || 0));
  const strokePadding = style.strokeEnabled ? style.strokeWidth * 2 : 0;
  const shadowPadding = style.shadowEnabled ? Math.max(Math.abs(style.shadowX), Math.abs(style.shadowY)) + style.shadowBlur : 0;
  return {
    width: Math.max(20, Math.ceil(metrics.width + strokePadding + shadowPadding + 8)),
    height: Math.max(20, Math.ceil(textHeight + strokePadding + shadowPadding + 8)),
  };
}

// 字体控件拖入后创建独立文字节点，节点保存当时的控件样式快照。
function addDroppedFont(componentId, event) {
  const component = fontComponentLibrary.get(componentId);
  if (!component) return;
  const dimensions = measureFontComponent(component);
  const point = pointerToScene(event);
  const position = snapNodePosition({ x: point.x, y: point.y, width: dimensions.width, height: dimensions.height });
  const node = sceneState.addFontNode({
    name: component.name,
    componentId: component.id,
    componentSnapshot: component,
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

function changeSelectedLayerOrder(delta) {
  const node = sceneState.moveLayer(activeNodeId, delta);
  if (!node) return false;
  renderSceneNodes();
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
  elements.assetList.querySelectorAll('[data-resource-id], [data-button-component-id], [data-font-component-id]').forEach((item) => item.classList.remove('selected', 'is-dragging'));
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
    if (event.target.closest('[data-component-placeholder="文字"]')) openTextEditorDialog();
    if (event.target.closest('[data-close-button-editor]')) {
      if (elements.buttonResourcePickerDialog.open) elements.buttonResourcePickerDialog.close();
      elements.buttonEditorDialog.close();
    }
    if (event.target.closest('[data-open-button-child-manager]')) openButtonChildManager();
    if (event.target.closest('[data-close-button-child-manager]')) closeButtonChildManager();
    if (event.target.closest('[data-close-button-child-image-editor]')) closeButtonChildImageEditor();
    const buttonChildType = event.target.closest('[data-add-button-child]');
    if (buttonChildType) {
      const child = buttonChildLayerManager.add(buttonChildType.dataset.addButtonChild);
      renderButtonChildLayerManager();
      if (child?.type === '贴图') openButtonChildImageEditor(child.id, { pickImage: true });
    }
    const buttonChildLayer = event.target.closest('[data-button-child-layer-id]');
    if (buttonChildLayer) {
      const child = buttonChildLayerManager.select(buttonChildLayer.dataset.buttonChildLayerId);
      activeButtonChildImageId = child?.type === '贴图' ? child.id : null;
      buttonPreviewMainNodeInteractive = child?.id === 'button-base';
      if (!buttonPreviewMainNodeInteractive) buttonPreviewInteraction = 'default';
      setButtonChildHighlightVisible(Boolean(activeButtonChildImageId));
      renderButtonChildLayerManager();
      renderButtonLivePreview();
    }
    const editButtonChild = event.target.closest('[data-edit-button-child]');
    if (editButtonChild) {
      const child = buttonChildLayerManager.select(editButtonChild.dataset.editButtonChild);
      buttonPreviewMainNodeInteractive = child?.id === 'button-base';
      if (child.type === '贴图') openButtonChildImageEditor(child.id);
      else renderButtonChildLayerManager();
    }
    const deleteButtonChild = event.target.closest('[data-delete-button-child]');
    if (deleteButtonChild) {
      buttonChildLayerManager.select(deleteButtonChild.dataset.deleteButtonChild);
      deleteSelectedButtonChild();
    }
    if (event.target.closest('#pickButtonChildImage')) openButtonChildImagePicker();
    if (event.target.closest('#clearButtonChildImage')) {
      if (buttonChildLayerManager.clearImage(activeButtonChildImageId)) renderButtonChildImageEditor();
    }
    if (event.target.closest('[data-close-button-resource-picker]')) elements.buttonResourcePickerDialog.close();
    if (event.target.closest('[data-close-text-editor]')) elements.textEditorDialog.close();
    const clearButtonImage = event.target.closest('[data-clear-button-image]');
    if (clearButtonImage) clearButtonDraftImage(clearButtonImage.dataset.clearButtonImage);
    const editButtonComponent = event.target.closest('[data-edit-button-component]');
    if (editButtonComponent) openButtonEditorDialog(editButtonComponent.dataset.editButtonComponent);
    const deleteButtonComponent = event.target.closest('[data-delete-button-component]');
    if (deleteButtonComponent) requestDeleteButtonComponent(deleteButtonComponent.dataset.deleteButtonComponent);
    const editFontComponent = event.target.closest('[data-edit-font-component]');
    if (editFontComponent) openTextEditorDialog(editFontComponent.dataset.editFontComponent);
    const deleteFontComponent = event.target.closest('[data-delete-font-component]');
    if (deleteFontComponent) requestDeleteFontComponent(deleteFontComponent.dataset.deleteFontComponent);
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
  elements.createFontComponent.addEventListener('click', createFontComponentFromEditor);
  elements.readSystemFonts.addEventListener('click', () => {
    if (!systemFontReadAttempted) void loadSystemFontFamilies();
  });
  elements.loadCustomFont.addEventListener('click', () => {
    elements.customFontInput.value = '';
    elements.customFontInput.click();
  });
  elements.customFontInput.addEventListener('change', () => {
    const [file] = elements.customFontInput.files;
    if (file) void loadCustomFontFile(file);
  });
  [
    elements.textComponentContent,
    elements.textFontFamily,
    elements.textFontSize,
    elements.textFontWeight,
    elements.textFontItalic,
    elements.textAlign,
    elements.textColor,
    elements.textStrokeEnabled,
    elements.textStrokeColor,
    elements.textStrokeWidth,
    elements.textShadowEnabled,
    elements.textShadowColor,
    elements.textShadowX,
    elements.textShadowY,
    elements.textShadowBlur,
  ].forEach((input) => {
    input.addEventListener('input', () => textComponentPreview.render());
    input.addEventListener('change', () => textComponentPreview.render());
  });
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
    pendingFontDeleteId = null;
  });

  // [DIY新增-按钮控件创建] 创建后进入左侧按钮资源目录；不触发画布节点创建。
  elements.createButtonComponent.addEventListener('click', createButtonComponentFromDraft);

  elements.buttonPreviewDisabled.addEventListener('change', () => {
    buttonPreviewInteraction = 'default';
    renderButtonLivePreview();
  });
  elements.buttonChildDisabledOnly.addEventListener('change', () => {
    if (buttonChildLayerManager.setDisabledOnly(activeButtonChildImageId, elements.buttonChildDisabledOnly.checked)) renderButtonChildImageEditor();
  });
  elements.buttonChildHighlight.addEventListener('change', renderButtonLivePreview);
  [
    [elements.buttonChildX, 'x'],
    [elements.buttonChildY, 'y'],
    [elements.buttonChildScaleX, 'scaleX'],
    [elements.buttonChildScaleY, 'scaleY'],
  ].forEach(([input, field]) => {
    input.addEventListener('input', () => updateButtonChildGeometryFromInputs(field));
    input.addEventListener('change', () => updateButtonChildGeometryFromInputs(field));
  });
  // 必须监听整个按钮预览。子贴图在主节点下面时，事件会先落在主节点上；
  // 仍要能拖动图层列表中已选中的子贴图。
  elements.buttonLiveControl.addEventListener('pointerdown', beginButtonChildCanvasDrag);
  elements.buttonLiveControl.addEventListener('pointermove', moveButtonChildCanvasDrag);
  elements.buttonLiveControl.addEventListener('pointerup', finishButtonChildCanvasDrag);
  elements.buttonLiveControl.addEventListener('pointercancel', finishButtonChildCanvasDrag);
  // 图层列表从上到下显示；可拖动子节点到任意图层前后，基础按钮节点固定在最底。
  elements.buttonChildLayers.addEventListener('dragstart', (event) => {
    const row = event.target.closest('.button-child-layer-row');
    if (!row) return;
    buttonChildLayerDragId = row.dataset.buttonChildLayerId;
    row.classList.add('is-dragging');
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', buttonChildLayerDragId);
  });
  elements.buttonChildLayers.addEventListener('dragover', (event) => {
    const row = event.target.closest('.button-child-layer-row');
    if (!buttonChildLayerDragId || !row || row.dataset.buttonChildLayerId === buttonChildLayerDragId) return;
    event.preventDefault();
    elements.buttonChildLayers.querySelectorAll('.is-drop-before, .is-drop-after').forEach((entry) => entry.classList.remove('is-drop-before', 'is-drop-after'));
    const beforeTarget = event.clientY < row.getBoundingClientRect().top + row.getBoundingClientRect().height / 2;
    row.classList.add(beforeTarget ? 'is-drop-before' : 'is-drop-after');
    event.dataTransfer.dropEffect = 'move';
  });
  elements.buttonChildLayers.addEventListener('dragleave', (event) => {
    const row = event.target.closest('.button-child-layer-row');
    if (row && !row.contains(event.relatedTarget)) row.classList.remove('is-drop-before', 'is-drop-after');
  });
  elements.buttonChildLayers.addEventListener('drop', (event) => {
    const row = event.target.closest('.button-child-layer-row');
    if (!buttonChildLayerDragId || !row) return;
    event.preventDefault();
    const beforeTarget = event.clientY < row.getBoundingClientRect().top + row.getBoundingClientRect().height / 2;
    buttonChildLayerManager.moveToVisualPosition(buttonChildLayerDragId, row.dataset.buttonChildLayerId, beforeTarget);
    buttonChildLayerDragId = null;
    renderButtonChildLayerManager();
    renderButtonLivePreview();
  });
  elements.buttonChildLayers.addEventListener('dragend', () => {
    buttonChildLayerDragId = null;
    elements.buttonChildLayers.querySelectorAll('.is-dragging, .is-drop-before, .is-drop-after').forEach((entry) => entry.classList.remove('is-dragging', 'is-drop-before', 'is-drop-after'));
  });
  elements.buttonLiveControl.addEventListener('pointerenter', () => {
    if (elements.buttonPreviewDisabled.checked || !isButtonPreviewInteractionEnabled()) return;
    buttonPreviewInteraction = 'hover';
    renderButtonLivePreview();
  });
  elements.buttonLiveControl.addEventListener('pointerleave', () => {
    if (elements.buttonPreviewDisabled.checked || !isButtonPreviewInteractionEnabled()) return;
    buttonPreviewInteraction = 'default';
    renderButtonLivePreview();
  });
  elements.buttonLiveControl.addEventListener('pointerdown', (event) => {
    // 子贴图自己的 pointerdown 必须先用于拖拽，不能被按钮的按下态重新渲染打断。
    if (event.target.closest('[data-button-child-image-id]')) return;
    if (event.button !== 0 || elements.buttonPreviewDisabled.checked || !isButtonPreviewInteractionEnabled()) return;
    buttonPreviewInteraction = 'pressed';
    renderButtonLivePreview();
    event.preventDefault();
  });
  elements.buttonLiveControl.addEventListener('pointerup', () => {
    if (elements.buttonPreviewDisabled.checked || !isButtonPreviewInteractionEnabled()) return;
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
    activeButtonChildImageId = null;
    buttonChildLayerManager.reset(null);
    closeButtonChildManager();
    elements.buttonChildImageEditor.hidden = true;
    elements.buttonChildHighlight.checked = false;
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
    const resourceItem = event.target.closest('[data-resource-id], [data-button-component-id], [data-font-component-id]');
    if (!resourceItem || event.button !== 0) return;
    resourceDrag = {
      kind: resourceItem.dataset.buttonComponentId ? 'button' : (resourceItem.dataset.fontComponentId ? 'font' : 'image'),
      resourceId: resourceItem.dataset.resourceId ?? null,
      componentId: resourceItem.dataset.buttonComponentId ?? null,
      fontComponentId: resourceItem.dataset.fontComponentId ?? null,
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
  // 自定义贴图区接收资源管理器拖入的图片；仅在该目录中接管原生文件拖放。
  elements.assetList.addEventListener('dragenter', (event) => {
    if (activeResourceFolder !== 'custom' || !hasExternalFiles(event.dataTransfer)) return;
    event.preventDefault();
    elements.assetList.classList.add('is-external-drop-target');
  });
  elements.assetList.addEventListener('dragover', (event) => {
    if (activeResourceFolder !== 'custom' || !hasExternalFiles(event.dataTransfer)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    elements.assetList.classList.add('is-external-drop-target');
  });
  elements.assetList.addEventListener('dragleave', (event) => {
    if (!elements.assetList.contains(event.relatedTarget)) elements.assetList.classList.remove('is-external-drop-target');
  });
  elements.assetList.addEventListener('drop', (event) => {
    elements.assetList.classList.remove('is-external-drop-target');
    if (activeResourceFolder !== 'custom') return;
    event.preventDefault();
    importCustomImageFiles(event.dataTransfer?.files ?? []);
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
      const fontComponentId = resourceDrag.fontComponentId;
      const sourceItem = resourceDrag.source;
      clearResourceDrag();
      if (shouldCreate && kind === 'image') void addDroppedImage(resourceId, event, sourceItem);
      if (shouldCreate && kind === 'button') void addDroppedButton(componentId, event);
      if (shouldCreate && kind === 'font') addDroppedFont(fontComponentId, event);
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
    importCustomImageFiles(elements.customImageInput.files);
    elements.customImageInput.value = '';
  });
  elements.muteResourceWarning.addEventListener('click', () => {
    localStorage.setItem(warningMuteKey, '1');
    elements.resourceDialog.close();
  });
  // 编辑器预留全页右键入口；当前不显示菜单也不执行动作。
  document.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  });
  // 编辑器不需要浏览器原生的双击选词/选图，也不允许页面内图片被原生拖出。
  document.addEventListener('dblclick', (event) => {
    event.preventDefault();
  });
  document.addEventListener('dragstart', (event) => {
    if (event.target instanceof HTMLImageElement) event.preventDefault();
  });
  // 浏览器默认会把从资源管理器拖入的文件导航为新页面；全页禁止该默认行为。
  // 真实导入只由上方“自定义贴图”目录的 drop 处理器完成。
  document.addEventListener('dragover', (event) => {
    if (hasExternalFiles(event.dataTransfer)) event.preventDefault();
  });
  document.addEventListener('drop', (event) => {
    if (hasExternalFiles(event.dataTransfer)) event.preventDefault();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeCanvasDropdowns();
      return;
    }
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement || target?.isContentEditable) return;
    if (!elements.buttonChildManager.hidden) {
      const increaseChildLayer = event.key === '+' || event.code === 'NumpadAdd' || (event.code === 'Equal' && event.shiftKey);
      const decreaseChildLayer = event.key === '-' || event.code === 'NumpadSubtract' || event.code === 'Minus';
      if (increaseChildLayer || decreaseChildLayer) {
        if (changeButtonChildLayerOrder(increaseChildLayer ? 1 : -1)) event.preventDefault();
        return;
      }
      if (event.key === 'Delete') {
        if (deleteSelectedButtonChild()) event.preventDefault();
        return;
      }
    }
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
      if (changeSelectedLayerOrder(increaseLayer ? 1 : -1)) event.preventDefault();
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
