(() => {
  // [DIY导出-默认关卡差异] PvzBetaHook 启动 DIY 关卡时先恢复内置 NormalDIY，
  // 再按 Feature.patches 覆盖字节。本模块复刻 Hook 的非零默认片段，只导出相对差异，
  // 绝不把用户选择的完整 βdiy 原文件缓存或写入资源包。
  const DEFAULT_DIY_SIZE = 0x20000;
  const NORMAL_DIY_PATCHES = Object.freeze([
    [140, [0x0A]], [234, [0x32]], [312, [0x32]], [318, [0x04]], [330, [0xD7, 0xD4, 0xB6, 0xA8, 0xD2, 0xE5, 0xB9, 0xD8, 0xBF, 0xA8]],
    [1068, [0xCC, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF]], [1348, [0x03]], [1400, [0x20, 0x9B, 0xE4, 0x07]], [1620, [0xFF, 0xFF, 0xFF, 0xFF]],
    [2092, [0x01]], [2388, [0x08, 0x07]], [2468, [0x01]], [2476, [0x01]], [5376, [0xFF, 0xFF, 0xFF, 0xFF]], [9472, [0xFF, 0xFF, 0xFF, 0xFF]], [13568, [0xFF, 0xFF, 0xFF, 0xFF]],
    [17668, [0xA0, 0x0F]], [17676, [0xA0, 0x0F]], [17680, [0xD0, 0x07]], [17684, [0xB8, 0x0B]], [17688, [0xE8, 0x03]], [17692, [0xAC, 0x0D]], [17696, [0xD0, 0x07]], [17700, [0xE8, 0x03]], [17712, [0xD0, 0x07]], [17716, [0xD0, 0x07]], [17720, [0xD0, 0x07]], [17724, [0xDC, 0x05]], [17728, [0xE8, 0x03]], [17732, [0xD0, 0x07]], [17736, [0xE8, 0x03]], [17740, [0xE8, 0x03]], [17744, [0x01]], [17748, [0xE8, 0x03]], [17752, [0xE8, 0x03]], [17756, [0xDC, 0x05]], [17760, [0xDC, 0x05]], [17772, [0xA0, 0x0F]], [17776, [0xB8, 0x0B]], [17780, [0xE8, 0x03]], [17784, [0xD0, 0x07]], [17788, [0xD0, 0x07]], [17792, [0xD0, 0x07]], [17796, [0x70, 0x17]],
    [17800, [0x01]], [17804, [0x01]], [17808, [0x02]], [17812, [0x02]], [17816, [0x04]], [17820, [0x02]], [17824, [0x04]], [17828, [0x07]], [17832, [0x05]], [17836, [0x01]], [17840, [0x01]], [17844, [0x03]], [17848, [0x07]], [17852, [0x03]], [17856, [0x03]], [17860, [0x03]], [17864, [0x02]], [17868, [0x04]], [17872, [0x04]], [17876, [0x04]], [17880, [0x03]], [17884, [0x04]], [17888, [0x05]], [17892, [0x0A]], [17896, [0x0A]], [17900, [0x0A]], [17904, [0x02]], [17908, [0x04]], [17912, [0x03]], [17916, [0x03]], [17920, [0x03]], [17924, [0x04]], [17928, [0x0A]],
    [63216, [0xCC]], [63257, [0xCC, 0xCC, 0xCC, 0xCC, 0xCC, 0xCC, 0xCC]],
  ]);

  function createNormalDiyBytes() {
    const bytes = new Uint8Array(DEFAULT_DIY_SIZE);
    NORMAL_DIY_PATCHES.forEach(([offset, patch]) => bytes.set(patch, offset));
    return bytes;
  }

  function asDiyBytes(value) {
    if (value instanceof Uint8Array) return value;
    if (value instanceof ArrayBuffer) return new Uint8Array(value);
    if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
    throw new Error('无法读取关卡 βdiy 字节');
  }

  // 缺失尾部按 00 处理，与读取器的短文件规则一致；因此短文件仍能准确覆盖默认基线中的非零字节。
  function createNormalDiyDifferencePatches(value) {
    const input = asDiyBytes(value);
    if (input.byteLength > DEFAULT_DIY_SIZE) throw new Error('关卡 βdiy 文件超过默认差异基线范围');
    const baseline = createNormalDiyBytes();
    const patches = [];
    let offset = 0;
    while (offset < DEFAULT_DIY_SIZE) {
      const current = offset < input.byteLength ? input[offset] : 0;
      if (current === baseline[offset]) {
        offset += 1;
        continue;
      }
      const start = offset;
      const bytes = [];
      while (offset < DEFAULT_DIY_SIZE) {
        const next = offset < input.byteLength ? input[offset] : 0;
        if (next === baseline[offset]) break;
        bytes.push(next);
        offset += 1;
      }
      patches.push(Object.freeze({ offset: start, bytes: Object.freeze(bytes) }));
    }
    return Object.freeze(patches);
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, {
    DEFAULT_DIY_SIZE,
    createNormalDiyBytes,
    createNormalDiyDifferencePatches,
  });
})();
