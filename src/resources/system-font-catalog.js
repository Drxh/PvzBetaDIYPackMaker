(() => {
  const LOCALIZED_FONT_NAMES = Object.freeze({
    'Microsoft YaHei': '微软雅黑',
    'Microsoft YaHei UI': '微软雅黑 UI',
    'Microsoft JhengHei': '微软正黑体',
    SimSun: '宋体',
    NSimSun: '新宋体',
    SimHei: '黑体',
    KaiTi: '楷体',
    FangSong: '仿宋',
    LiSu: '隶书',
    YouYuan: '幼圆',
    DengXian: '等线',
    STSong: '华文宋体',
    STXihei: '华文细黑',
    STKaiti: '华文楷体',
    STFangsong: '华文仿宋',
    STLiti: '华文隶书',
    STXingkai: '华文行楷',
    STZhongsong: '华文中宋',
    FZShuTi: '方正舒体',
    FZYaoti: '方正姚体',
  });

  const FALLBACK_FONTS = Object.freeze([
    'Microsoft YaHei', 'SimSun', 'SimHei', 'KaiTi', 'FangSong', 'Segoe UI', 'Arial', 'Times New Roman', 'Courier New',
  ]);

  function displayNameFor(family, localName = '') {
    const localized = LOCALIZED_FONT_NAMES[family];
    if (localized) return `${localized}（${family}）`;
    if (/[\u3400-\u9fff]/.test(localName) && localName !== family) return `${localName}（${family}）`;
    return family;
  }

  function toFontEntry(family, localName = '') {
    return Object.freeze({ family, label: displayNameFor(family, localName) });
  }

  // 浏览器支持时请求系统字体权限；不支持或被拒绝时，仅提供可靠的常见字体后备列表。
  async function readSystemFontFamilies() {
    if (typeof window.queryLocalFonts !== 'function') {
      return { families: FALLBACK_FONTS.map((family) => toFontEntry(family)), source: 'fallback' };
    }
    try {
      const fonts = await window.queryLocalFonts();
      const families = new Map();
      fonts.forEach((font) => {
        const family = String(font.family || '').trim();
        if (!family || families.has(family)) return;
        families.set(family, toFontEntry(family, String(font.fullName || '').trim()));
      });
      const entries = [...families.values()].sort((left, right) => left.label.localeCompare(right.label, 'zh-CN'));
      return { families: entries.length ? entries : FALLBACK_FONTS.map((family) => toFontEntry(family)), source: entries.length ? 'system' : 'fallback' };
    } catch {
      return { families: FALLBACK_FONTS.map((family) => toFontEntry(family)), source: 'fallback' };
    }
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { FALLBACK_FONTS, readSystemFontFamilies });
})();
