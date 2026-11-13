(() => {
  // 图片控制柄只修改缩放，基准始终是完整图片画布（包括透明边缘），不改原始宽高或 X/Y。
  function resizeButtonChildImageScale(start, handle, deltaX, deltaY) {
    const horizontal = /[ew]/.test(handle);
    const vertical = /[ns]/.test(handle);
    const width = start.naturalWidth * start.scaleX;
    const height = start.naturalHeight * start.scaleY;
    if (!(width > 0 && height > 0)) return { scaleX: start.scaleX, scaleY: start.scaleY };
    const factorX = horizontal ? 1 + (handle.includes('w') ? -deltaX : deltaX) / width : 1;
    const factorY = vertical ? 1 + (handle.includes('n') ? -deltaY : deltaY) / height : 1;
    let scaleX = start.scaleX * factorX;
    let scaleY = start.scaleY * factorY;
    // 只有角点联动；边中点即使锁定比例，也只能改变对应轴。
    if (horizontal && vertical && start.lockAspect) {
      const requested = Math.abs(factorX - 1) >= Math.abs(factorY - 1) ? factorX : factorY;
      const factor = Math.max(.01 / start.scaleX, .01 / start.scaleY, requested);
      scaleX = start.scaleX * factor;
      scaleY = start.scaleY * factor;
    }
    // 与子控件管理器保持相同精度及最小缩放，防止穿过原点后翻转图片。
    const normalize = (value) => Math.max(.01, Math.round(value * 100) / 100);
    return { scaleX: normalize(scaleX), scaleY: normalize(scaleY) };
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { resizeButtonChildImageScale });
})();
