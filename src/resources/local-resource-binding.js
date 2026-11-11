(() => {
const { parseResourceManifest } = window.PvzBetaDIYMaker;
const imageExtensions = ['.png', '.jpg', '.jpeg', '.gif'];

function imageFileNames(resource) {
  return resource.path.includes('.') ? [resource.path] : imageExtensions.map((extension) => `${resource.path}${extension}`);
}

async function readFirstImage(binding, resource) {
  for (const fileName of imageFileNames(resource)) {
    const indexedEntry = binding.imageFileIndex?.get(fileName.toLowerCase());
    if (indexedEntry) {
      const file = indexedEntry instanceof File ? indexedEntry : await indexedEntry.getFile();
      return { file, fileName: file.name };
    }
    if (binding.imagesFiles) {
      const file = binding.imagesFiles.find((candidate) => candidate.name.toLowerCase() === fileName.toLowerCase());
      if (file) return { file, fileName: file.name };
      continue;
    }
    try {
      const file = await binding.imagesDirectoryHandle.getFileHandle(fileName).then((handle) => handle.getFile());
      return { file, fileName };
    } catch (error) {
      if (error.name !== 'NotFoundError') throw error;
    }
  }
  return null;
}

async function resolveImagesDirectory(binding) {
  if (binding.imagesFiles || !binding.imagesDirectoryHandle) return binding;
  try {
    const nestedImages = await binding.imagesDirectoryHandle.getDirectoryHandle('images');
    return { ...binding, imagesDirectoryHandle: nestedImages };
  } catch (error) {
    if (error.name !== 'NotFoundError') throw error;
    return binding;
  }
}

async function buildImageFileIndex(binding) {
  const index = new Map();
  if (binding.imagesFiles) {
    binding.imagesFiles.forEach((file) => index.set(file.name.toLowerCase(), file));
    return index;
  }
  for await (const entry of binding.imagesDirectoryHandle.values()) {
    if (entry.kind === 'file') index.set(entry.name.toLowerCase(), entry);
  }
  return index;
}

function listImageResources(manifest) {
  return [...manifest.values()]
    .filter((resource) => resource.folder === 'images')
    .sort((left, right) => left.id.localeCompare(right.id));
}

async function loadPreviewForResource(resource, binding) {
  const image = await readFirstImage(binding, resource);
  if (!image) return null;
  return Object.freeze({
    objectUrl: URL.createObjectURL(image.file),
    resource,
    fileName: image.fileName,
  });
}

async function hasAnyImageFile(binding) {
  if (binding.imagesFiles) return binding.imagesFiles.length > 0;
  for await (const entry of binding.imagesDirectoryHandle.values()) {
    if (entry.kind === 'file') return true;
  }
  return false;
}

async function loadBoundResources(binding) {
  const xmlFile = binding?.resourcesXmlFile ?? (binding?.resourcesXmlHandle && await binding.resourcesXmlHandle.getFile());
  if (!xmlFile || (!binding.imagesFiles && !binding.imagesDirectoryHandle)) {
    throw new Error('请选择 resources.xml 和 images 文件夹。');
  }

  if (!xmlFile.name.toLowerCase().endsWith('.xml')) {
    throw new Error('选择的不是 XML 文件。');
  }
  const resolvedBinding = await resolveImagesDirectory(binding);
  if (!(await hasAnyImageFile(resolvedBinding))) {
    throw new Error('选择的 images 文件夹为空，或无法读取。');
  }

  const manifest = parseResourceManifest(await xmlFile.text());
  const imageFileIndex = await buildImageFileIndex(resolvedBinding);

  return Object.freeze({ manifest, binding: Object.freeze({ ...resolvedBinding, imageFileIndex }) });
}

async function loadPreviewForDDImage(catalogEntry, resources) {
  if (!catalogEntry) return null;
  const resource = resources.manifest.get(catalogEntry.name);
  if (!resource) return null;

  return loadPreviewForResource(resource, resources.binding);
}

window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, {
  listImageResources,
  loadBoundResources,
  loadPreviewForDDImage,
  loadPreviewForResource,
});
})();
