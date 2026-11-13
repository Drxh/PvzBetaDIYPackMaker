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
        strokeWidth: strokeEnabled ? clamp(input.strokeWidth, 0, 128, 1) : 0,
        radius: kind === 'rounded-rect'
          ? clamp(input.radius, 0, Math.min(width, height) / 2, 12)
          : 0,
      });
    }

    function createSvg(definition) {
      const { width, height, fill, fillOpacity, strokeEnabled, stroke, strokeWidth, radius, kind } = definition;
      const strokeAttributes = strokeEnabled
        ? ` stroke="${stroke}" stroke-width="${strokeWidth}"`
        : '';
      let content = '';
      if (kind === 'ellipse') {
        content = `<ellipse cx="${width / 2}" cy="${height / 2}" rx="${Math.max(0, width / 2 - strokeWidth / 2)}" ry="${Math.max(0, height / 2 - strokeWidth / 2)}" fill="${fill}" fill-opacity="${fillOpacity}"${strokeAttributes}/>`;
      } else if (kind === 'triangle') {
        const inset = strokeEnabled ? strokeWidth / 2 : 0;
        content = `<polygon points="${width / 2},${inset} ${Math.max(inset, width - inset)},${Math.max(inset, height - inset)} ${inset},${Math.max(inset, height - inset)}" fill="${fill}" fill-opacity="${fillOpacity}"${strokeAttributes}/>`;
      } else {
        const inset = strokeEnabled ? strokeWidth / 2 : 0;
        const rectRadius = kind === 'rounded-rect' ? Math.max(0, radius - inset) : 0;
        content = `<rect x="${inset}" y="${inset}" width="${Math.max(0, width - inset * 2)}" height="${Math.max(0, height - inset * 2)}" rx="${rectRadius}" ry="${rectRadius}" fill="${fill}" fill-opacity="${fillOpacity}"${strokeAttributes}/>`;
      }
      // 矩形子层在编辑器用 transform 缩放，在 Scene 用图片宽高缩放。
      // SVG 默认 xMidYMid meet 会在非等比显示框内留白，导致实际矩形不随 ScaleX/Y 拉伸。
      // 仅矩形取消内部等比适配；其他形状和普通图片保持原有路径。
      const viewportMapping = kind === 'rect' ? ' preserveAspectRatio="none"' : '';
      // 停用旧默认等比映射：return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${content}</svg>`;
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"${viewportMapping}>${content}</svg>`;
    }

    function add(input = {}) {
      const definition = normalizeDefinition(input);
      const asset = Object.freeze({
        id: `shape:${nextId++}`,
        name: String(input.name ?? '').trim() || `形状贴图 ${assets.length + 1}`,
        kind: definition.kind,
        typeLabel: '形状贴图',
        definition,
        objectUrl: URL.createObjectURL(new Blob([createSvg(definition)], { type: 'image/svg+xml' })),
      });
      assets.push(asset);
      return asset;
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

    return Object.freeze({ add, get, list, revokeAll, normalizeDefinition, createSvg });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createShapeAssetLibrary });
})();
