// [DIY工程文件] 只处理浏览器制作器工程的保存和读取；不定义 DLL、运行时或 βdiy 文件语法。
// [DIY工程扩展检查] 新增编辑器功能时，必须先判断其数据是否应随工程保存/读取；需要跨会话恢复的内容须同步接入快照、校验与恢复，纯临时 UI 状态则明确排除，避免遗漏。
(() => {
  const PROJECT_FORMAT = 'PVZ_BETA_DIY_PACK_MAKER_PROJECT';
  const PROJECT_VERSION = 1;
  const PROJECT_EXTENSION = '.pvzdiyproject.json';

  function clone(value) {
    return typeof structuredClone === 'function' ? structuredClone(value) : JSON.parse(JSON.stringify(value));
  }

  function ensureProjectFileName(value) {
    const base = String(value ?? '').trim().replace(/\.pvzdiyproject\.json$/iu, '');
    if (!base || /[\\/:*?"<>|\u0000-\u001f]/u.test(base)) return null;
    return `${base}${PROJECT_EXTENSION}`;
  }

  // [DIY工程信息] 导出字段属于工程元数据；不把浏览器 File、Object URL 或未经验证的大型临时对象写入 JSON。
  function normalizeProjectInfo(value = {}) {
    const info = value && typeof value === 'object' ? value : {};
    const text = (key, limit = 160) => String(info[key] ?? '').trim().slice(0, limit);
    const iconDataUrl = String(info.iconDataUrl ?? '');
    return Object.freeze({
      author: text('author', 32),
      packageId: text('packageId', 160),
      version: text('version', 64) || 'v0.0.1',
      description: text('description', 2000),
      // 80×70 PNG 会非常小；只接受图片 Data URL，避免把路径或 blob: 写入工程。
      iconDataUrl: /^data:image\/png;base64,[A-Za-z0-9+/=]+$/u.test(iconDataUrl) ? iconDataUrl : '',
    });
  }

  function removeTransientResourceFields(value) {
    if (Array.isArray(value)) return value.map(removeTransientResourceFields);
    if (!value || typeof value !== 'object') return value;
    const copy = {};
    Object.entries(value).forEach(([key, entry]) => {
      // projectMeta 仅供浏览器内 Ctrl+Z 标识工程名称；工程 JSON 的名称仍唯一写在 meta.name。
      if (['objectUrl', 'previewUrl', 'framePreviewUrl', 'file', 'ownsObjectUrl', 'projectMeta'].includes(key)) return;
      copy[key] = removeTransientResourceFields(entry);
    });
    return copy;
  }

  function containsTransientResourceUrl(value) {
    if (typeof value === 'string') return value.startsWith('blob:');
    if (Array.isArray(value)) return value.some(containsTransientResourceUrl);
    if (!value || typeof value !== 'object') return false;
    return Object.values(value).some(containsTransientResourceUrl);
  }

  function collectReferencedCustomFontIds(value, output = new Set()) {
    if (Array.isArray(value)) {
      value.forEach((entry) => collectReferencedCustomFontIds(entry, output));
      return output;
    }
    if (!value || typeof value !== 'object') return output;
    if (typeof value.fontResourceId === 'string' && /^custom-font:[A-Za-z0-9_-]+$/u.test(value.fontResourceId)) output.add(value.fontResourceId);
    Object.values(value).forEach((entry) => collectReferencedCustomFontIds(entry, output));
    return output;
  }

  function validateProjectSnapshot(project) {
    if (!project || typeof project !== 'object' || Array.isArray(project)) throw new Error('工程数据缺失');
    if (!project.scenes || !Array.isArray(project.scenes.scenes) || !project.scenes.scenes.length) throw new Error('工程场景数据无效');
    if (!project.variables || typeof project.variables !== 'object') throw new Error('工程变量数据无效');
    if (!project.buttonComponents || !Array.isArray(project.buttonComponents.components)) throw new Error('工程按钮数据无效');
    if (!project.fontComponents || !Array.isArray(project.fontComponents.components)) throw new Error('工程文字数据无效');
    if (!project.shapeAssets || !Array.isArray(project.shapeAssets.assets)) throw new Error('工程形状数据无效');
    if (!project.levels || !Array.isArray(project.levels.levels)) throw new Error('工程关卡数据无效');
    const sceneIds = new Set();
    project.scenes.scenes.forEach((scene) => {
      const id = String(scene?.id ?? '').trim();
      if (!id || sceneIds.has(id) || !Array.isArray(scene.nodes)) throw new Error('工程场景 ID 或节点数据无效');
      sceneIds.add(id);
    });
    if (containsTransientResourceUrl(project)) throw new Error('工程文件不能包含浏览器临时图片地址');
    return true;
  }

  function validateCustomFontReferences(fonts) {
    const ids = new Set();
    (fonts ?? []).forEach((font) => {
      const id = String(font?.id ?? '').trim();
      const family = String(font?.family ?? '').trim();
      const fileName = String(font?.fileName ?? font?.name ?? '').trim();
      if (!/^custom-font:[A-Za-z0-9_-]+$/u.test(id) || ids.has(id) || !family || !fileName || !/\.(ttf|otf|woff2?)$/iu.test(fileName)) {
        throw new Error(`自定义字体引用无效：${fileName || id || '未知字体'}`);
      }
      ids.add(id);
    });
  }

  function validateDocument(document) {
    if (!document || typeof document !== 'object' || Array.isArray(document)) throw new Error('工程文件格式无效');
    if (document.format !== PROJECT_FORMAT) throw new Error('不是 DIY Pack Maker 工程文件');
    if (document.version !== PROJECT_VERSION) throw new Error(`不支持的工程版本：${document.version ?? '未知'}`);
    if (!document.meta || typeof document.meta !== 'object') throw new Error('工程文件缺少工程头');
    if (!String(document.meta.name ?? '').trim()) throw new Error('工程文件缺少工程名称');
    if (!Array.isArray(document.customAssets)) throw new Error('工程文件缺少自定义贴图数据');
    // v1 早期工程没有 customFonts 字段时按空列表处理，避免阻断已经保存的工程。
    if (document.customFonts != null && !Array.isArray(document.customFonts)) throw new Error('工程文件的自定义字体数据无效');
    if (document.customFontDirectory != null && (typeof document.customFontDirectory !== 'object' || Array.isArray(document.customFontDirectory))) throw new Error('工程文件的字体目录数据无效');
    validateCustomFontReferences(document.customFonts ?? []);
    validateProjectSnapshot(document.project);
    const assetIds = new Set();
    document.customAssets.forEach((asset) => {
      const id = String(asset?.id ?? '').trim();
      if (!/^custom:\d+$/.test(id) || assetIds.has(id)) throw new Error('自定义贴图 ID 无效或重复');
      assetIds.add(id);
    });
    return true;
  }

  function hydrateCustomResourceUrls(project, customAssetLibrary) {
    const hydrated = clone(project);
    const hydrate = (value) => {
      if (Array.isArray(value)) return value.map(hydrate);
      if (!value || typeof value !== 'object') return value;
      const copy = {};
      Object.entries(value).forEach(([key, entry]) => { copy[key] = hydrate(entry); });
      const asset = customAssetLibrary?.get(copy.resourceId ?? copy.ddImage);
      if (asset) {
        if (copy.resourceId) {
          copy.objectUrl = asset.objectUrl;
          copy.ownsObjectUrl = false;
        }
        if (copy.ddImage === asset.id) copy.previewUrl = asset.objectUrl;
      }
      return copy;
    };
    return hydrate(hydrated);
  }

  // [DIY工程文件-按钮原生贴图恢复] 工程 JSON 只留 resourceId；读取时由调用方按已绑定资源重新生成临时 URL。
  async function hydrateProjectResourceUrls(project, { customAssetLibrary, resolveNativeImage, revokeNativeImage } = {}) {
    const hydrated = clone(project);
    const createdNativeUrls = [];
    const hydrate = async (value) => {
      if (Array.isArray(value)) return Promise.all(value.map((entry) => hydrate(entry)));
      if (!value || typeof value !== 'object') return value;
      const copy = {};
      for (const [key, entry] of Object.entries(value)) copy[key] = await hydrate(entry);

      const customAsset = customAssetLibrary?.get(copy.resourceId ?? copy.ddImage);
      if (customAsset) {
        if (copy.resourceId) {
          copy.objectUrl = customAsset.objectUrl;
          copy.ownsObjectUrl = false;
        }
        if (copy.ddImage === customAsset.id) copy.previewUrl = customAsset.objectUrl;
        return copy;
      }

      if (copy.source === 'native' && copy.resourceId && !copy.objectUrl) {
        if (typeof resolveNativeImage !== 'function') throw new Error(`原生贴图无法恢复：${copy.name || copy.resourceId}`);
        const resolved = await resolveNativeImage(String(copy.resourceId), copy);
        if (!resolved?.objectUrl) throw new Error(`原生贴图无法读取：${copy.name || copy.resourceId}`);
        copy.objectUrl = resolved.objectUrl;
        copy.ownsObjectUrl = resolved.ownsObjectUrl !== false;
        createdNativeUrls.push(copy.objectUrl);
      }
      return copy;
    };

    try {
      return await hydrate(hydrated);
    } catch (error) {
      if (typeof revokeNativeImage === 'function') createdNativeUrls.forEach((objectUrl) => revokeNativeImage(objectUrl));
      throw error;
    }
  }

  async function buildProjectDocument({ snapshot, customAssetLibrary, customFontLibrary, name, projectInfo = null, createdAt = null, now = () => new Date().toISOString() } = {}) {
    // 编辑期快照允许携带预览 blob URL；写入文件前必须先剔除，落盘内容仍会被严格校验。
    const portableProject = removeTransientResourceFields(snapshot);
    validateProjectSnapshot(portableProject);
    // [DIY修复-工程名与文件名分离] meta.name 是项目的业务名称，不能按 Windows 文件名规则
    // 清洗，更不能在“另存为”时被用户选定的文件名覆盖。文件名只由调用方用于保存目标。
    const projectName = String(name ?? '').trim();
    if (!projectName) throw new Error('工程名称无效');
    if (!customAssetLibrary?.exportProjectAssets) throw new Error('自定义贴图库未就绪');
    const updatedAt = now();
    const referencedFontIds = collectReferencedCustomFontIds(portableProject);
    const customFonts = customFontLibrary?.exportProjectFonts
      ? customFontLibrary.exportProjectFonts().filter((font) => referencedFontIds.has(font.id))
      : [];
    return {
      format: PROJECT_FORMAT,
      version: PROJECT_VERSION,
      meta: {
        name: projectName,
        createdAt: String(createdAt || updatedAt),
        updatedAt,
        ...normalizeProjectInfo(projectInfo),
      },
      customAssets: await customAssetLibrary.exportProjectAssets(),
      // 字体只保存家族/文件定位信息，不把大型字体字节塞入工程 JSON。
      customFonts,
      customFontDirectory: customFontLibrary?.getDirectory ? customFontLibrary.getDirectory() : null,
      project: portableProject,
    };
  }

  async function inspectProjectFile(file) {
    if (!file || typeof file.text !== 'function') throw new Error('请选择工程 JSON 文件');
    let document;
    try {
      document = JSON.parse(await file.text());
    } catch {
      throw new Error('工程文件不是有效 JSON');
    }
    validateDocument(document);
    return Object.freeze({
      document,
      name: String(document.meta.name).trim(),
      projectInfo: normalizeProjectInfo(document.meta),
    });
  }

  async function readProjectFile(file, customAssetLibrary, customFontLibrary = null) {
    const inspected = await inspectProjectFile(file);
    if (!customAssetLibrary?.stageProjectAssets) throw new Error('自定义贴图库未就绪');
    const stage = customAssetLibrary.stageProjectAssets(inspected.document.customAssets);
    const fontReferences = customFontLibrary?.validateProjectFonts
      ? customFontLibrary.validateProjectFonts(inspected.document.customFonts ?? [])
      : (inspected.document.customFonts ?? []);
    return Object.freeze({
      document: inspected.document,
      stage,
      fontReferences,
      fontDirectory: inspected.document.customFontDirectory ?? null,
      name: inspected.name,
      // 工程读取阶段必须把 meta 中的工程信息一起交给 app；否则读取后再次打开工程信息会丢失作者、图标等字段。
      projectInfo: inspected.projectInfo,
    });
  }

  function downloadProjectDocument(projectDocument, fileName) {
    const text = `${JSON.stringify(projectDocument, null, 2)}\n`;
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json;charset=utf-8' }));
    const anchor = window.document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    anchor.hidden = true;
    window.document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  // [DIY工程文件] 浏览器原生“另存为”已选择目标后，用同一份 JSON 内容写入；不持久化 FileSystemHandle。
  async function writeProjectDocument(fileHandle, projectDocument) {
    if (!fileHandle || typeof fileHandle.createWritable !== 'function') throw new Error('保存位置不可写入');
    const writable = await fileHandle.createWritable();
    try {
      await writable.write(`${JSON.stringify(projectDocument, null, 2)}\n`);
    } finally {
      await writable.close();
    }
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, {
    PROJECT_FILE_FORMAT: PROJECT_FORMAT,
    PROJECT_FILE_VERSION: PROJECT_VERSION,
    PROJECT_FILE_EXTENSION: PROJECT_EXTENSION,
    ensureProjectFileName,
    normalizeProjectInfo,
    validateProjectSnapshot,
    validateProjectDocument: validateDocument,
    buildProjectDocument,
    inspectProjectFile,
    readProjectFile,
    hydrateCustomResourceUrls,
    hydrateProjectResourceUrls,
    downloadProjectDocument,
    writeProjectDocument,
  });
})();
