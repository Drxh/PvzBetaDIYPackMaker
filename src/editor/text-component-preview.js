(() => {
  // 文字控件当前只负责编辑器内实时预览；透明贴图导出会在打包阶段单独接入。
  function createTextComponentPreview(elements) {
    function valueOf(element, fallback = '') {
      return element?.value ?? fallback;
    }

    function parseColor(color) {
      const hex = String(color ?? '').trim().replace('#', '');
      if (!/^[0-9a-f]{6}$/i.test(hex)) return null;
      return {
        red: Number.parseInt(hex.slice(0, 2), 16),
        green: Number.parseInt(hex.slice(2, 4), 16),
        blue: Number.parseInt(hex.slice(4, 6), 16),
      };
    }

    function luminance(color) {
      const channel = (value) => {
        const normalized = value / 255;
        return normalized <= 0.03928
          ? normalized / 12.92
          : ((normalized + 0.055) / 1.055) ** 2.4;
      };
      return (channel(color.red) * 0.2126) + (channel(color.green) * 0.7152) + (channel(color.blue) * 0.0722);
    }

    function contrastRatio(left, right) {
      const leftLum = luminance(left);
      const rightLum = luminance(right);
      return (Math.max(leftLum, rightLum) + 0.05) / (Math.min(leftLum, rightLum) + 0.05);
    }

    function applyAdaptiveCanvas(textColor, strokeColor, hasStroke, shadowColor, hasShadow) {
      if (!elements.canvas) return;

      const visibleColors = [parseColor(textColor)].filter(Boolean);
      if (hasStroke) visibleColors.push(parseColor(strokeColor));
      if (hasShadow) visibleColors.push(parseColor(shadowColor));
      if (!visibleColors.length) return;

      // 同时出现浅色文字和深色描边时，深/浅底色都会吞掉其中一层。
      // 选取让所有可见颜色的最低对比度最高的中性背景。
      const candidates = ['#101827', '#394452', '#707984', '#e7ebf0'].map(parseColor);
      const background = candidates.reduce((best, candidate) => {
        const score = Math.min(...visibleColors.map((color) => contrastRatio(color, candidate)));
        return !best || score > best.score ? { color: candidate, score } : best;
      }, null).color;
      const backgroundLum = luminance(background);
      const toHex = (value) => value.toString(16).padStart(2, '0');
      const backgroundHex = `#${toHex(background.red)}${toHex(background.green)}${toHex(background.blue)}`;
      const labelColor = contrastRatio(parseColor('#ffffff'), background) >= contrastRatio(parseColor('#111827'), background)
        ? '#ffffff'
        : '#111827';

      elements.canvas.style.setProperty('--font-preview-background', backgroundHex);
      elements.canvas.style.setProperty('--font-preview-grid-color', backgroundLum > 0.5 ? 'rgba(17, 24, 39, .12)' : 'rgba(255, 255, 255, .11)');
      elements.canvas.style.setProperty('--font-preview-label-color', labelColor);
    }

    // 浏览器的 -webkit-text-stroke 会在部分中文字体上产生尖锐的折角。
    // 用环形文字阴影组成描边，让所有字体都使用同一套圆润的外轮廓。
    function createOutlineShadows(color, width) {
      const radius = Math.max(0, Number(width) || 0);
      if (radius <= 0) return [];

      const steps = Math.max(16, Math.ceil(radius * 12));
      return Array.from({ length: steps }, (_, index) => {
        const angle = (Math.PI * 2 * index) / steps;
        const x = (Math.cos(angle) * radius).toFixed(2);
        const y = (Math.sin(angle) * radius).toFixed(2);
        return `${x}px ${y}px 0 ${color}`;
      });
    }

    function render() {
      const text = valueOf(elements.content, '示例文字') || '示例文字';
      const size = Math.max(1, Number.parseInt(valueOf(elements.fontSize, '36'), 10) || 36);
      const strokeEnabled = Boolean(elements.strokeEnabled?.checked);
      const shadowEnabled = Boolean(elements.shadowEnabled?.checked);
      const strokeWidth = strokeEnabled ? Math.max(0, Number.parseInt(valueOf(elements.strokeWidth, '0'), 10) || 0) : 0;
      const textColor = valueOf(elements.textColor, '#ffffff');
      const strokeColor = valueOf(elements.strokeColor, '#111827');
      const shadowColor = valueOf(elements.shadowColor, '#000000');

      elements.preview.textContent = text;
      elements.preview.style.fontFamily = valueOf(elements.fontFamily, 'Microsoft YaHei');
      elements.preview.style.fontSize = `${size}px`;
      elements.preview.style.fontWeight = valueOf(elements.fontWeight, '700');
      elements.preview.style.fontStyle = elements.italic?.checked ? 'italic' : 'normal';
      elements.preview.style.textAlign = valueOf(elements.textAlign, 'center');
      elements.preview.style.alignContent = valueOf(elements.verticalAlign, 'center');
      elements.preview.style.color = textColor;
      const effects = createOutlineShadows(strokeColor, strokeWidth);
      if (shadowEnabled) {
        effects.push(`${valueOf(elements.shadowX, '2')}px ${valueOf(elements.shadowY, '2')}px ${valueOf(elements.shadowBlur, '0')}px ${shadowColor}`);
      }
      elements.preview.style.webkitTextStroke = '0 transparent';
      elements.preview.style.textShadow = effects.join(', ') || 'none';

      elements.preview.classList.toggle('is-left', valueOf(elements.textAlign, 'center') === 'left');
      elements.preview.classList.toggle('is-right', valueOf(elements.textAlign, 'center') === 'right');
      elements.preview.classList.toggle('is-top', valueOf(elements.verticalAlign, 'center') === 'start');
      elements.preview.classList.toggle('is-bottom', valueOf(elements.verticalAlign, 'center') === 'end');
      elements.preview.classList.toggle('is-stroked', strokeWidth > 0);
      elements.preview.classList.toggle('is-shadowed', shadowEnabled);
      elements.strokeFields.hidden = !strokeEnabled;
      elements.shadowFields.hidden = !shadowEnabled;
      applyAdaptiveCanvas(textColor, strokeColor, strokeWidth > 0, shadowColor, shadowEnabled);
    }

    return Object.freeze({ render });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createTextComponentPreview });
})();
