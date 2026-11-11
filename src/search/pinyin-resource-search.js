(() => {
  function normalize(value) {
    return String(value ?? '').toLocaleLowerCase('zh-CN').replace(/[\s_\-]/g, '');
  }

  function isOrderedSubsequence(query, candidate) {
    let queryIndex = 0;
    for (const character of candidate) {
      if (character === query[queryIndex]) queryIndex += 1;
      if (queryIndex === query.length) return true;
    }
    return query.length === 0;
  }

  function buildPinyinVariants(value) {
    const text = String(value ?? '');
    const convert = window.pinyinPro?.pinyin;
    if (typeof convert !== 'function') return [];
    try {
      const syllables = convert(text, { toneType: 'none', type: 'array' });
      if (!Array.isArray(syllables) || !syllables.length) return [];
      const normalizedSyllables = syllables.map(normalize).filter(Boolean);
      return [normalizedSyllables.join(''), normalizedSyllables.map((syllable) => syllable[0]).join('')];
    } catch {
      return [];
    }
  }

  // 支持原文、完整拼音、首字母与有序模糊匹配：例如“LF”可匹配“来飞”的 lai-fei。
  function matchesPinyinResourceSearch(query, ...values) {
    const normalizedQuery = normalize(query);
    if (!normalizedQuery) return true;
    return values.some((value) => {
      const variants = [normalize(value), ...buildPinyinVariants(value)];
      return variants.some((variant) => variant.includes(normalizedQuery) || isOrderedSubsequence(normalizedQuery, variant));
    });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { matchesPinyinResourceSearch });
})();
