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
  createSceneState,
  createCanvasPreferences,
  createControlAlignmentSnapper,
  testDllScene,
} = window.PvzBetaDIYMaker;

const elements = {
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
  for (const resource of resources) {
    const item = document.createElement('button');
    item.className = 'asset-item resource-image-item';
    item.type = 'button';
    item.draggable = false;
    item.dataset.resourceId = resource.id;
    const catalogEntry = ddImageCatalog.find((entry) => entry.name === resource.id);
    item.innerHTML = `<span class="asset-thumb resource-thumb"></span><span><b>${resource.id.replace(/^IMAGE_/, '')}</b><small>${catalogEntry?.address ?? resource.id}</small></span><em>⋮⋮</em>`;
    elements.assetList.append(item);
    void renderResourceThumbnail(resource, catalogEntry, item);
  }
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

  for (const asset of customAssetLibrary.assets) {
    const item = document.createElement('button');
    item.className = 'asset-item resource-image-item';
    item.type = 'button';
    item.draggable = false;
    item.dataset.resourceId = asset.id;
    item.innerHTML = `<span class="asset-thumb resource-thumb"><img src="${asset.objectUrl}" alt="" /></span><span><b>${asset.name}</b><small>自定义贴图</small></span><em>⋮⋮</em>`;
    elements.assetList.append(item);
  }
}

function renderButtonFolder() {
  activeResourceFolder = 'button';
  setResourceBindingVisibility(false);
  renderAssetTitle('button');
  elements.assetList.classList.remove('icon-view');
  elements.assetList.innerHTML = '<button class="import-custom-image" type="button" data-component-placeholder="按钮">＋ 新增按钮</button>';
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
        <span class="asset-thumb component-image">▰</span><span><b>原生贴图</b><small>已加载 · 点击浏览图片</small></span><em>›</em>
      </button>` : ''}
    <button class="asset-item resource-folder" data-open-custom-folder type="button">
      <span class="asset-thumb component-custom">▰</span><span><b>自定义贴图</b><small>${customAssetLibrary.assets.length} 个贴图</small></span><em>›</em>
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
      <span class="asset-thumb component-image">▰</span><span><b>贴图</b><small>${boundResources ? '原生贴图已加载' : '原生贴图未绑定'} · ${customAssetLibrary.assets.length} 个自定义贴图</small></span><em>›</em>
    </button>
    <button class="asset-item resource-component" data-open-button-folder type="button" aria-label="按钮组件">
      <span class="asset-thumb component-button">▣</span><span><b>按钮</b><small>组件</small></span>
    </button>
    <button class="asset-item resource-component" data-open-text-folder type="button" aria-label="文字组件">
      <span class="asset-thumb component-font">T</span><span><b>文字</b><small>组件</small></span>
    </button>
  `;
}

function renderSceneNodes() {
  elements.sceneCards.innerHTML = sceneState.nodes.map((node) => `
    <button class="scene-card ${node.type === '图片' ? 'scene-image-node' : ''}" type="button" aria-label="${node.name}" data-node-id="${node.id}" style="z-index:${node.drawOrder};left:${node.x / 8}%;top:${node.y / 6}%;width:${node.width / 8}%;height:${node.height / 6}%;">
      ${renderNodeArtwork(node)}
    </button>
  `).join('');
  renderLayerList();
}

function renderLayerList() {
  elements.layerList.innerHTML = [...sceneState.nodes].sort((a, b) => b.drawOrder - a.drawOrder).map((node) => `
    <button class="layer-row" type="button" data-node-id="${node.id}"><span>${node.type === '图片' ? '▧' : '▣'}</span>${node.name}<small>${node.type}</small></button>
  `).join('');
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

function renderNodeArtwork(node) {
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
  elements.assetList.querySelectorAll('[data-resource-id]').forEach((item) => item.classList.remove('selected'));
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
    if (event.target.closest('[data-import-custom-image]')) elements.customImageInput.click();
    const viewButton = event.target.closest('[data-resource-view]');
    if (viewButton) {
      resourceViewMode = viewButton.dataset.resourceView;
      if (activeResourceFolder === 'native') renderNativeImageFolder();
      if (activeResourceFolder === 'custom') renderCustomImageFolder();
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (event.target.closest('.canvas-dropdown')) return;
    closeCanvasDropdowns();
  }, true);

  elements.assetList.addEventListener('pointerdown', (event) => {
    const resourceItem = event.target.closest('[data-resource-id]');
    if (!resourceItem || event.button !== 0) return;
    resourceDrag = {
      resourceId: resourceItem.dataset.resourceId,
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
        resourceDrag.source.classList.add('selected');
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
      const resourceId = resourceDrag.resourceId;
      const sourceItem = resourceDrag.source;
      clearResourceDrag();
      if (shouldCreate) void addDroppedImage(resourceId, event, sourceItem);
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
