// [DIY新增-DLL 导出配置] 仅维护导出前的临时元数据与 80×70 图标裁剪预览。
// 不写工程、不写历史，也不在本阶段生成或修改 DLL。
(() => {
  const MAX_META_UNITS = 16;
  const ICON_WIDTH = 80;
  const ICON_HEIGHT = 70;
  const ICON_LIMIT_BYTES = 20 * 1024;
  const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

  // [DIY新增-DLL 图标压缩] PNG 使用 zlib 数据流；超限时转为带透明色的调色板 PNG，
  // 80×70 的索引扫描线最多约 5.7KB，确保最终图标能满足 ExtraDIYList 的 20.0KB 上限。
  const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let index = 0; index < table.length; index += 1) {
      let value = index;
      for (let bit = 0; bit < 8; bit += 1) value = (value & 1) ? (0xedb88320 ^ (value >>> 1)) : (value >>> 1);
      table[index] = value >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    let value = 0xffffffff;
    for (const byte of bytes) value = CRC_TABLE[(value ^ byte) & 0xff] ^ (value >>> 8);
    return (value ^ 0xffffffff) >>> 0;
  }

  function uint32Bytes(value) {
    return new Uint8Array([(value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff]);
  }

  function joinBytes(parts) {
    const result = new Uint8Array(parts.reduce((size, part) => size + part.length, 0));
    let offset = 0;
    parts.forEach((part) => { result.set(part, offset); offset += part.length; });
    return result;
  }

  function pngChunk(type, content) {
    const typeBytes = new TextEncoder().encode(type);
    const checksum = crc32(joinBytes([typeBytes, content]));
    return joinBytes([uint32Bytes(content.length), typeBytes, content, uint32Bytes(checksum)]);
  }

  async function deflateBytes(bytes) {
    if (typeof CompressionStream !== 'function') return null;
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  async function canvasToPngBlob(canvas) {
    return new Promise((resolve, reject) => canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('浏览器无法编码 PNG 图标。'));
    }, 'image/png'));
  }

  async function encodePalettePng(canvas) {
    const context = canvas.getContext('2d', { willReadFrequently: true });
    const { data, width, height } = context.getImageData(0, 0, ICON_WIDTH, ICON_HEIGHT);
    const hasTransparency = Array.from(data).some((_, index) => index % 4 === 3 && data[index] < 128);
    // 有透明像素时保留一个透明调色板项，使用 2/3/2 色阶；否则使用完整的 3/3/2 色阶。
    const redBits = hasTransparency ? 2 : 3;
    const palette = [];
    const paletteIndex = new Map();
    const pixels = new Uint8Array(width * height);
    if (hasTransparency) {
      palette.push([0, 0, 0, 0]);
      paletteIndex.set('transparent', 0);
    }
    for (let pixel = 0; pixel < pixels.length; pixel += 1) {
      const offset = pixel * 4;
      if (hasTransparency && data[offset + 3] < 128) {
        pixels[pixel] = 0;
        continue;
      }
      const red = data[offset] & (0xff << (8 - redBits));
      const green = data[offset + 1] & 0xe0;
      const blue = data[offset + 2] & 0xc0;
      const key = `${red},${green},${blue}`;
      let index = paletteIndex.get(key);
      if (index === undefined) {
        index = palette.length;
        paletteIndex.set(key, index);
        palette.push([red, green, blue, 255]);
      }
      pixels[pixel] = index;
    }
    const scanlines = new Uint8Array(height * (width + 1));
    for (let row = 0; row < height; row += 1) {
      const target = row * (width + 1);
      scanlines[target] = 0;
      scanlines.set(pixels.subarray(row * width, (row + 1) * width), target + 1);
    }
    const compressed = await deflateBytes(scanlines);
    if (!compressed) throw new Error('当前浏览器不支持 PNG 压缩，无法保证图标不超过 20.0KB。');
    const header = new Uint8Array(13);
    header.set(uint32Bytes(width), 0);
    header.set(uint32Bytes(height), 4);
    header.set([8, 3, 0, 0, 0], 8);
    const colorTable = new Uint8Array(palette.length * 3);
    palette.forEach(([red, green, blue], index) => colorTable.set([red, green, blue], index * 3));
    const parts = [PNG_SIGNATURE, pngChunk('IHDR', header), pngChunk('PLTE', colorTable)];
    if (hasTransparency) parts.push(pngChunk('tRNS', Uint8Array.from(palette, ([,,, alpha]) => alpha)));
    parts.push(pngChunk('IDAT', compressed), pngChunk('IEND', new Uint8Array()));
    return new Blob([joinBytes(parts)], { type: 'image/png' });
  }

  async function compressIconCanvas(canvas) {
    const lossless = await canvasToPngBlob(canvas);
    if (lossless.size <= ICON_LIMIT_BYTES) return Object.freeze({ blob: lossless, compressed: false });
    const palettePng = await encodePalettePng(canvas);
    if (palettePng.size <= ICON_LIMIT_BYTES) return Object.freeze({ blob: palettePng, compressed: true });
    throw new Error('图标无法压缩到 20.0KB 以内，请换用细节更少的图片。');
  }

  function measureCjkEquivalentLength(value) {
    return Array.from(String(value ?? '')).reduce((total, character) => (
      total + (character.codePointAt(0) <= 0x7f ? 1 : 2)
    ), 0);
  }

  // [DIY调整-导出字段] 仍按中文等效长度计算，但界面只简洁显示剩余“字符”数量。
  function formatRemainingMetaLength(value) {
    const remaining = Math.max(0, MAX_META_UNITS - measureCjkEquivalentLength(value)) / 2;
    return `还可输入 ${Number.isInteger(remaining) ? remaining : remaining.toFixed(1)} 个字符`;
  }

  // [DIY包标识符] 工程只保存 com.<中间名>.<6 位秒级时间 ID>。中间名允许留空，
  // 但导出 JSON / DLL 时由调用方补为 modpack；ID 改动只提示冲突风险，不阻止用户保存。
  const PACKAGE_ID_SUFFIX_LENGTH = 6;

  function isPackageIdentifierSegment(value, { allowEmpty = false, length = null } = {}) {
    const text = String(value ?? '').trim();
    if (!text && allowEmpty) return true;
    if (!/^[a-z0-9]+$/i.test(text)) return false;
    return length === null || text.length === length;
  }

  function makePackageIdentifier(middle = '', suffix = '') {
    return `com.${String(middle ?? '').trim().toLowerCase()}.${String(suffix ?? '').trim().toLowerCase()}`;
  }

  function parsePackageIdentifier(value) {
    const matched = new RegExp(`^com\\.([a-z0-9]*)\\.([a-z0-9]{${PACKAGE_ID_SUFFIX_LENGTH}})$`, 'i').exec(String(value ?? '').trim());
    if (!matched) return null;
    return Object.freeze({ middle: matched[1].toLowerCase(), suffix: matched[2].toLowerCase() });
  }

  // [DIY包标识符-时间 ID] 直接使用当前秒级时间的 6 位 Base36 表示；保留完整时间顺序且比毫秒 ID 更短。
  function generatePackageIdentifierSuffix(now = Date.now()) {
    const timestamp = Math.floor(Math.max(0, Number(now) || Date.now()) / 1000);
    return timestamp.toString(36).slice(-PACKAGE_ID_SUFFIX_LENGTH).padStart(PACKAGE_ID_SUFFIX_LENGTH, '0');
  }

  function generatePackageIdentifier(middle = '', now = Date.now()) {
    const safeMiddle = isPackageIdentifierSegment(middle, { allowEmpty: true }) ? String(middle).trim() : '';
    return makePackageIdentifier(safeMiddle, generatePackageIdentifierSuffix(now));
  }

  function ensurePackageIdentifier(value) {
    const parsed = parsePackageIdentifier(value);
    return parsed ? makePackageIdentifier(parsed.middle, parsed.suffix) : generatePackageIdentifier();
  }

  function validatePackageIdentifierParts(middle, suffix) {
    if (!isPackageIdentifierSegment(middle, { allowEmpty: true })) return '包标识符中间名只能使用英文字母或数字。';
    if (!isPackageIdentifierSegment(suffix, { length: PACKAGE_ID_SUFFIX_LENGTH })) return `包标识符 ID 必须为 ${PACKAGE_ID_SUFFIX_LENGTH} 位英文字母或数字。`;
    return '';
  }

  function createDllExportMenuController({ elements, getDefaultPackageName, getDefaultProjectInfo = () => ({}), shouldForceBakeNativeImages = () => false, getRuntimeExportPlan, showMessage }) {
    let sourceImage = null;
    let sourceUrl = null;
    let crop = { zoom: 1, offsetX: 0, offsetY: 0 };
    let templateBuffer = null;
    let packageIdentifierUnlocked = false;

    function setError(message = '') {
      elements.dllExportError.textContent = message;
      elements.dllExportError.hidden = !message;
    }

    function syncMetaFields() {
      const packageName = String(elements.dllExportPackageName.value ?? '').trim();
      const author = String(elements.dllExportAuthor.value ?? '').trim();
      // [DIY调整-导出字段] 常规输入显示按等效长度计算的剩余字符；超限时沿用红色状态。
      const syncLimitHint = (hint, value, label) => {
        const overflow = measureCjkEquivalentLength(value) > MAX_META_UNITS;
        hint.hidden = false;
        hint.textContent = overflow ? `${label}最多 8 个字符。` : formatRemainingMetaLength(value);
        hint.classList.toggle('is-over-limit', overflow);
      };
      syncLimitHint(elements.dllExportPackageNameHint, packageName, '关卡包名字');
      syncLimitHint(elements.dllExportAuthorHint, author, '作者');
    }

    function readPackageIdentifier({ exportFallback = false } = {}) {
      const middle = String(elements.dllExportPackageMiddle.value ?? '').trim();
      const suffix = String(elements.dllExportPackageSuffix.value ?? '').trim();
      const parsed = parsePackageIdentifier(makePackageIdentifier(middle, suffix));
      if (!parsed) return Object.freeze({ error: '包标识符中间名只能使用英文字母或数字，ID 必须为 6 位英文字母或数字。', value: '' });
      return Object.freeze({ error: '', value: makePackageIdentifier(parsed.middle || (exportFallback ? 'modpack' : ''), parsed.suffix), parsed });
    }

    // [DIY包标识符-ID 锁] 解除锁定只改变导出窗口输入状态，不写入工程也不创建历史。
    function setPackageIdentifierLocked(locked) {
      packageIdentifierUnlocked = !locked;
      elements.dllExportPackageSuffix.disabled = locked;
      elements.dllExportPackageIdLock.textContent = locked ? '🔒' : '🔓';
      elements.dllExportPackageIdLock.title = locked ? '解除 ID 锁定' : '锁定 ID';
      elements.dllExportPackageIdLock.setAttribute('aria-label', locked ? '解除包唯一标识 ID 锁定' : '锁定包唯一标识 ID');
      elements.dllExportPackageIdLock.setAttribute('aria-pressed', String(!locked));
      elements.dllExportPackageIdWarning.hidden = locked;
    }

    function updatePackageIdentifierWarning() {
      elements.dllExportPackageIdWarning.hidden = !packageIdentifierUnlocked;
    }

    function renderIconCrop() {
      const canvas = elements.dllExportIconCanvas;
      if (!canvas) return;
      const context = canvas.getContext('2d');
      context.clearRect(0, 0, ICON_WIDTH, ICON_HEIGHT);
      if (!sourceImage) {
        elements.dllExportIconCrop.hidden = true;
        return;
      }
      const baseScale = Math.max(ICON_WIDTH / sourceImage.naturalWidth, ICON_HEIGHT / sourceImage.naturalHeight);
      const scale = baseScale * crop.zoom;
      const width = sourceImage.naturalWidth * scale;
      const height = sourceImage.naturalHeight * scale;
      const travelX = Math.max(0, (width - ICON_WIDTH) / 2);
      const travelY = Math.max(0, (height - ICON_HEIGHT) / 2);
      const x = (ICON_WIDTH - width) / 2 + travelX * (crop.offsetX / 100);
      const y = (ICON_HEIGHT - height) / 2 + travelY * (crop.offsetY / 100);
      context.drawImage(sourceImage, x, y, width, height);
      elements.dllExportIconCrop.hidden = false;
    }

    function resetIcon() {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      sourceImage = null;
      sourceUrl = null;
      crop = { zoom: 1, offsetX: 0, offsetY: 0 };
      elements.dllExportIconInput.value = '';
      elements.dllExportIconZoom.value = '1';
      elements.dllExportIconOffsetX.value = '0';
      elements.dllExportIconOffsetY.value = '0';
      renderIconCrop();
    }

    // [DIY工程信息图标同步] 工程信息保存的是 80×70 的 data URL；打开 DLL 导出时直接作为默认图标，
    // 但仅初始化当前导出会话，用户在此后的裁剪或移除不会回写工程信息。
    function loadIconSource(source, { revokeOnReset = false, reset = true } = {}) {
      if (reset) resetIcon();
      if (!source) return;
      if (revokeOnReset) sourceUrl = source;
      const image = new Image();
      image.onload = () => {
        sourceImage = image;
        renderIconCrop();
      };
      image.onerror = () => {
        resetIcon();
        setError('无法读取该图标文件。');
      };
      image.src = source;
    }

    function validate() {
      const packageName = String(elements.dllExportPackageName.value ?? '').trim();
      const author = String(elements.dllExportAuthor.value ?? '').trim();
      if (!packageName) return '请输入关卡包名字。';
      if (!author) return '请输入作者。';
      if (measureCjkEquivalentLength(packageName) > MAX_META_UNITS) return '关卡包名字最多为 8 个中文字符等效长度。';
      if (measureCjkEquivalentLength(author) > MAX_META_UNITS) return '作者最多为 8 个中文字符等效长度。';
      const packageIdentifier = readPackageIdentifier({ exportFallback: true });
      if (packageIdentifier.error) return packageIdentifier.error;
      return '';
    }

    async function loadEmbeddedDllTemplate() {
      if (templateBuffer) return true;
      try {
        const buffer = await window.PvzBetaDIYMaker.getEmbeddedNewDiyDllTemplate();
        const bytes = new Uint8Array(buffer);
        window.PvzBetaDIYMaker.findNewDiyDllResource(bytes, 'PVZMOD_INFO', 1);
        window.PvzBetaDIYMaker.findNewDiyDllResource(bytes, 'DIY_PACKAGE_METADATA', 2);
        window.PvzBetaDIYMaker.findNewDiyDllResource(bytes, 10, 3);
        window.PvzBetaDIYMaker.findNewDiyDllResource(bytes, 10, 4);
        templateBuffer = buffer;
        return true;
      } catch (error) {
        setError(error?.message || '内置 DLL 模板无法使用。');
        return false;
      }
    }

    function open() {
      const projectInfo = getDefaultProjectInfo?.() ?? {};
      loadIconSource(String(projectInfo.iconDataUrl ?? '').trim());
      elements.dllExportPackageName.value = String(getDefaultPackageName?.() ?? '').trim();
      // [DIY工程信息复用] 新建/顶部工程信息窗口保存的数据直接作为 DLL 导出的默认值，仍允许在导出前临时改动。
      elements.dllExportAuthor.value = String(projectInfo.author ?? '').trim();
      elements.dllExportVersion.value = String(projectInfo.version ?? '').trim() === 'v0.0.1' ? '' : String(projectInfo.version ?? '').trim();
      elements.dllExportDescription.value = String(projectInfo.description ?? '').trim();
      const identifier = parsePackageIdentifier(ensurePackageIdentifier(projectInfo.packageId));
      elements.dllExportPackageMiddle.value = identifier.middle;
      elements.dllExportPackageSuffix.value = identifier.suffix;
      setPackageIdentifierLocked(true);
      updatePackageIdentifierWarning();
      // [DIY导出-强制烘焙开关] 用户可手动启用；检测到缩放原生贴图时则锁定开启，
      // 防止运行时继续使用 DDImage 缩放而出现锚点偏移。
      const autoForceBake = Boolean(shouldForceBakeNativeImages?.());
      elements.dllExportForceBakeNativeImages.checked = autoForceBake;
      elements.dllExportForceBakeNativeImages.disabled = autoForceBake;
      elements.dllExportForceBakeNativeImages.title = autoForceBake ? '检测到缩放的原生贴图，已自动开启。' : '';
      setError();
      syncMetaFields();
      if (!elements.dllExportDialog.open) elements.dllExportDialog.showModal();
      void loadEmbeddedDllTemplate();
      elements.dllExportPackageName.focus();
    }

    function close() {
      resetIcon();
      if (elements.dllExportDialog.open) elements.dllExportDialog.close();
    }

    async function loadDllTemplate(file) {
      if (!file) return;
      if (!/\.dll$/i.test(file.name)) {
        setError('请选择 NewDIYDLL.dll 模板。');
        return;
      }
      try {
        const buffer = await file.arrayBuffer();
        // 先只探测三块固定资源，避免用户误选普通 DLL 后到导出末尾才失败。
        window.PvzBetaDIYMaker.findNewDiyDllResource(new Uint8Array(buffer), 'PVZMOD_INFO', 1);
        window.PvzBetaDIYMaker.findNewDiyDllResource(new Uint8Array(buffer), 'DIY_PACKAGE_METADATA', 2);
        window.PvzBetaDIYMaker.findNewDiyDllResource(new Uint8Array(buffer), 'DIY_PACKAGE_JSON', 3);
        window.PvzBetaDIYMaker.findNewDiyDllResource(new Uint8Array(buffer), 'DIY_PACKAGE_IMAGES', 4);
        templateBuffer = buffer;
        elements.dllExportTemplateHint.textContent = `已选择：${file.name}`;
        setError();
      } catch (error) {
        templateBuffer = null;
        elements.dllExportTemplateHint.textContent = '请选择 NewDIYDLL.dll';
        setError(error?.message || 'DLL 模板无效。');
      }
    }

    function downloadDll(buffer, fileName) {
      const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.microsoft.portable-executable' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    }

    async function loadIcon(file) {
      if (!file) return;
      if (!/^image\/(png|jpeg|webp)$/i.test(file.type) && !/\.(png|jpe?g|webp)$/i.test(file.name)) {
        setError('图标仅支持 PNG、JPEG 或 WebP 图片。');
        return;
      }
      resetIcon();
      const fileUrl = URL.createObjectURL(file);
      loadIconSource(fileUrl, { revokeOnReset: true, reset: false });
    }

    function attachEvents() {
      elements.dllExportPackageName.addEventListener('input', () => { setError(); syncMetaFields(); });
      elements.dllExportAuthor.addEventListener('input', () => { setError(); syncMetaFields(); });
      elements.dllExportPackageMiddle.addEventListener('input', () => setError());
      elements.dllExportPackageSuffix.addEventListener('input', () => { setError(); updatePackageIdentifierWarning(); });
      elements.dllExportPackageIdLock.addEventListener('click', () => setPackageIdentifierLocked(packageIdentifierUnlocked));
      elements.dllExportIconInput.addEventListener('change', () => { void loadIcon(elements.dllExportIconInput.files?.[0]); });
      elements.chooseDllExportIcon.addEventListener('click', () => elements.dllExportIconInput.click());
      elements.dllExportIconZoom.addEventListener('input', () => { crop.zoom = Number(elements.dllExportIconZoom.value) || 1; renderIconCrop(); });
      elements.dllExportIconOffsetX.addEventListener('input', () => { crop.offsetX = Number(elements.dllExportIconOffsetX.value) || 0; renderIconCrop(); });
      elements.dllExportIconOffsetY.addEventListener('input', () => { crop.offsetY = Number(elements.dllExportIconOffsetY.value) || 0; renderIconCrop(); });
      elements.dllExportRemoveIcon.addEventListener('click', resetIcon);
      elements.closeDllExport.addEventListener('click', close);
      elements.cancelDllExport.addEventListener('click', close);
      elements.dllExportDialog.addEventListener('close', resetIcon);
      elements.prepareDllExport.addEventListener('click', async () => {
        const error = validate();
        if (error) {
          setError(error);
          return;
        }
        if (!templateBuffer) {
          setError('请先选择 NewDIYDLL.dll 模板。');
          return;
        }
        try {
          const packageName = String(elements.dllExportPackageName.value ?? '').trim();
          const author = String(elements.dllExportAuthor.value ?? '').trim();
          const version = String(elements.dllExportVersion.value ?? '').trim() || 'v0.0.1';
          const description = String(elements.dllExportDescription.value ?? '').trim();
          const modId = readPackageIdentifier({ exportFallback: true }).value;
          const icon = sourceImage ? await compressIconCanvas(elements.dllExportIconCanvas) : null;
          // [DIY打包-DLL 贴图资源] 导出计划同时给出 JSON 与透明 PNG；两者必须在同一次
          // 构建中写入同一 DLL，避免 JSON 出现 Image(ID) 但 DLL 内没有对应资源。
          const runtimePlan = await getRuntimeExportPlan?.({
            forceBakeNativeImages: Boolean(elements.dllExportForceBakeNativeImages.checked),
          });
          if (!runtimePlan?.runtimeJson) throw new Error('无法生成场景 JSON。');
          const result = window.PvzBetaDIYMaker.patchNewDiyDllTemplate(templateBuffer, {
            packageName, author, version, description, modId,
            runtimeJson: JSON.stringify(runtimePlan.runtimeJson), images: runtimePlan.images ?? [],
            // 关卡图标单独写入模板 RCDATA #5，由 ExtraDIYList 在列表绘制时延迟解码。
            thumbnail: icon ? new Uint8Array(await icon.blob.arrayBuffer()) : null,
          });
          // 图标已完成 20KB 压缩并保留在本轮导出状态，下一阶段写入列表缩略图 RCDATA。
          const iconMessage = icon ? `图标已压缩为 ${(icon.blob.size / 1024).toFixed(1)} KB。` : '未设置关卡图标。';
          downloadDll(result, `${modId}.dll`);
          showMessage?.(`已导出 DLL：${modId}.dll。${iconMessage}`);
        } catch (compressionError) {
          setError(compressionError?.message || '图标压缩失败。');
        }
      });
    }

    return Object.freeze({ attachEvents, open, close, makePackageIdentifier, measureCjkEquivalentLength, compressIconCanvas });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, {
    createDllExportMenuController,
    makeDllExportPackageIdentifier: makePackageIdentifier,
    parseDllExportPackageIdentifier: parsePackageIdentifier,
    ensureDllExportPackageIdentifier: ensurePackageIdentifier,
    generateDllExportPackageIdentifier: generatePackageIdentifier,
    validateDllExportPackageIdentifierParts: validatePackageIdentifierParts,
    measureDllExportMetaLength: measureCjkEquivalentLength,
    compressDllExportIconCanvas: compressIconCanvas,
  });
})();
