(() => {
  // 形状贴图只在编辑会话内保存为 SVG Blob；后续导出层可将其统一转为目标格式。
  function createShapeAssetLibrary() {
    const assets = [];
    let nextId = 1;

    function clamp(value, minimum, maximum, fallback) {
      const number = Number(value);
      if (!Number.isFinite(number)) return fallback;
      return Math.min(maximum, Math.max(minimum, number));
    }

    function normalizeColor(value, fallback) {
      return /^#[0-9a-f]{6}$/i.test(String(value ?? '')) ? String(value) : fallback;
    }

    function normalizeDefinition(input = {}) {
      const kind = ['rect', 'rounded-rect', 'ellipse', 'triangle'].includes(input.kind) ? input.kind : 'rect';
      const width = Math.round(clamp(input.width, 1, 2048, 120));
      const height = Math.round(clamp(input.height, 1, 2048, 80));
      const strokeEnabled = Boolean(input.strokeEnabled);
      return Object.freeze({
        kind,
        width,
        height,
        fill: normalizeColor(input.fill, '#ffffff'),
        fillOpacity: clamp(input.fillOpacity, 0, 1, 1),
        strokeEnabled,
        stroke: normalizeColor(input.stroke, '#111827'),
        // [DIY停用-描边关闭清零旧逻辑] strokeWidth: strokeEnabled ? clamp(input.strokeWidth, 0, 128, 1) : 0;
        // 描边关闭时仍保留用户设置的宽度，重新启用描边无需重新输入。
        strokeWidth: clamp(input.strokeWidth, 0, 128, 1),
        radius: kind === 'rounded-rect'
          ? clamp(input.radius, 0, Math.min(width, height) / 2, 12)
          : 0,
      });
    }

    function createSvg(definition) {
      const { width, height, fill, fillOpacity, strokeEnabled, stroke, strokeWidth, radius, kind } = definition;
      const effectiveStrokeWidth = strokeEnabled ? strokeWidth : 0;
      const strokeAttributes = strokeEnabled
        ? ` stroke="${stroke}" stroke-width="${strokeWidth}"`
        : '';
      let content = '';
      if (kind === 'ellipse') {
        content = `<ellipse cx="${width / 2}" cy="${height / 2}" rx="${Math.max(0, width / 2 - effectiveStrokeWidth / 2)}" ry="${Math.max(0, height / 2 - effectiveStrokeWidth / 2)}" fill="${fill}" fill-opacity="${fillOpacity}"${strokeAttributes}/>`;
      } else if (kind === 'triangle') {
        const inset = effectiveStrokeWidth / 2;
        content = `<polygon points="${width / 2},${inset} ${Math.max(inset, width - inset)},${Math.max(inset, height - inset)} ${inset},${Math.max(inset, height - inset)}" fill="${fill}" fill-opacity="${fillOpacity}"${strokeAttributes}/>`;
      } else {
        const inset = effectiveStrokeWidth / 2;
        const rectRadius = kind === 'rounded-rect' ? Math.max(0, radius - inset) : 0;
        content = `<rect x="${inset}" y="${inset}" width="${Math.max(0, width - inset * 2)}" height="${Math.max(0, height - inset * 2)}" rx="${rectRadius}" ry="${rectRadius}" fill="${fill}" fill-opacity="${fillOpacity}"${strokeAttributes}/>`;
      }
      // [DIY修复-形状双轴缩放] 形状节点允许 ScaleX / ScaleY 独立变化，所有形状都必须填满 SVG 视口。
      // SVG 默认 xMidYMid meet 会在非等比显示框内留白，使圆角矩形、椭圆和三角形看起来没有跟随第二轴缩放。
      // [DIY停用-SVG仅矩形非等比映射] 旧逻辑只给 rect 设置 none，圆角矩形/椭圆/三角形会继续按默认比例留白。
      // const viewportMapping = kind === 'rect' ? ' preserveAspectRatio="none"' : '';
      const viewportMapping = ' preserveAspectRatio="none"';
      // 停用旧默认等比映射：return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${content}</svg>`;
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"${viewportMapping}>${content}</svg>`;
    }

    // [DIY新增-形状贴图资源编辑] 统一构建资源对象，保证新增与编辑使用相同的规范化定义和 SVG 预览。
    function createAssetRecord(id, input = {}) {
      const definition = normalizeDefinition(input);
      return Object.freeze({
        id,
        name: String(input.name ?? '').trim() || `形状贴图 ${assets.length + 1}`,
        kind: definition.kind,
        typeLabel: '形状贴图',
        definition,
        objectUrl: URL.createObjectURL(new Blob([createSvg(definition)], { type: 'image/svg+xml' })),
      });
    }

    function add(input = {}) {
      const asset = createAssetRecord(`shape:${nextId++}`, input);
      assets.push(asset);
      return asset;
    }

    // [DIY新增-形状贴图资源编辑] 按稳定资源 ID 更新定义，替换预览 URL 并回收旧资源 URL。
    function update(assetId, input = {}) {
      const index = assets.findIndex((asset) => asset.id === assetId);
      if (index < 0) return null;
      const previous = assets[index];
      const next = createAssetRecord(previous.id, { ...input, name: input.name ?? previous.name });
      assets[index] = next;
      URL.revokeObjectURL(previous.objectUrl);
      return next;
    }

    // [DIY新增-形状贴图资源删除] 删除资源并回收其预览 URL；画布节点的独立快照由主脚本保留。
    function remove(assetId) {
      const index = assets.findIndex((asset) => asset.id === assetId);
      if (index < 0) return null;
      const [removed] = assets.splice(index, 1);
      URL.revokeObjectURL(removed.objectUrl);
      return removed;
    }

    function list() {
      return [...assets];
    }

    function get(assetId) {
      return assets.find((asset) => asset.id === assetId) ?? null;
    }

    function revokeAll() {
      assets.forEach((asset) => URL.revokeObjectURL(asset.objectUrl));
    }

    // [DIY新增-工程历史形状贴图快照] 保存定义而非临时 Blob URL，恢复时重新生成预览资源。
    function getSnapshot() {
      return { assets: assets.map((asset) => ({ id: asset.id, name: asset.name, ...asset.definition })), nextId };
    }

    // [DIY新增-工程历史形状贴图恢复] 重新生成 SVG URL，旧 URL 延迟到页面卸载统一回收。
    function restoreSnapshot(snapshot) {
      if (!snapshot || !Array.isArray(snapshot.assets)) return false;
      assets.forEach((asset) => URL.revokeObjectURL(asset.objectUrl));
      assets.splice(0, assets.length, ...snapshot.assets.map((entry) => createAssetRecord(entry.id, entry)));
      const ids = assets.map((asset) => Number(String(asset.id).match(/^shape:(\d+)$/)?.[1] || 0));
      nextId = Math.max(Number(snapshot.nextId) || 1, ...ids.map((id) => id + 1));
      return true;
    }

    return Object.freeze({ add, update, remove, get, list, revokeAll, normalizeDefinition, createSvg, getSnapshot, restoreSnapshot });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createShapeAssetLibrary });
})();
