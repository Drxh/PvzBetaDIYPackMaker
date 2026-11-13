(() => {
  const imageSizes = new Map();

  // 两个画布共用设计尺寸：只读完整原图或相同文字度量，不读预览 DOM 的屏幕像素。
  async function resolveButtonDesignSize(component, readImageDimensions, measureText) {
    const url = component?.images?.default?.objectUrl;
    if (!url) return component?.texts?.default ? measureText(component.texts.default) : null;
    if (!imageSizes.has(url)) imageSizes.set(url, readImageDimensions(url));
    const size = await imageSizes.get(url);
    if (!size) imageSizes.delete(url);
    return size;
  }

  // 仅返回显示变换；缩放不回写按钮及其子图层的设计数据。
  function buttonDisplayScale(width, height, baseWidth, baseHeight) {
    return { x: width / baseWidth, y: height / baseHeight };
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { resolveButtonDesignSize, buttonDisplayScale });
})();
