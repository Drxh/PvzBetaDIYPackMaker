(() => {
  // [DIY导出-透明 PNG 光栅化] 将文字、形状和按钮复合状态渲染为透明 PNG；不依赖 DLL 或本地路径。
  function toCanvasSize(value) {
    return Math.max(1, Math.min(4096, Math.ceil(Number(value) || 1)));
  }

  function createCanvas(documentRef, width, height) {
    const canvas = documentRef.createElement('canvas');
    canvas.width = toCanvasSize(width);
    canvas.height = toCanvasSize(height);
    return canvas;
  }

  function canvasBlob(canvas) {
    return new Promise((resolve, reject) => canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('无法生成透明 PNG'));
    }, 'image/png'));
  }

  function drawShape(context, definition, width, height) {
    const value = definition ?? {};
    const fillOpacity = Math.max(0, Math.min(1, Number(value.fillOpacity) || 0));
    context.globalAlpha = fillOpacity;
    context.fillStyle = String(value.fill || '#ffffff');
    context.strokeStyle = String(value.stroke || '#111827');
    context.lineWidth = Math.max(0, Number(value.strokeWidth) || 0);
    const inset = value.strokeEnabled ? context.lineWidth / 2 : 0;
    context.beginPath();
    if (value.kind === 'ellipse') context.ellipse(width / 2, height / 2, Math.max(0, width / 2 - inset), Math.max(0, height / 2 - inset), 0, 0, Math.PI * 2);
    else if (value.kind === 'triangle') {
      context.moveTo(width / 2, inset);
      context.lineTo(width - inset, height - inset);
      context.lineTo(inset, height - inset);
      context.closePath();
    } else if (value.kind === 'rounded-rect') {
      context.roundRect(inset, inset, Math.max(0, width - inset * 2), Math.max(0, height - inset * 2), Math.max(0, Number(value.radius) || 0));
    } else context.rect(inset, inset, Math.max(0, width - inset * 2), Math.max(0, height - inset * 2));
    context.fill();
    if (value.strokeEnabled && context.lineWidth > 0) context.stroke();
    context.globalAlpha = 1;
  }

  function drawText(context, component, x, y, width, height) {
    const style = component?.style ?? {};
    const size = Math.max(1, Number(style.size) || 36);
    const weight = String(style.weight || '700');
    context.font = `${style.italic ? 'italic ' : ''}${weight} ${size}px "${String(style.family || 'Microsoft YaHei').replace(/"/gu, '')}"`;
    context.fillStyle = String(style.color || '#ffffff');
    const align = ['left', 'center', 'right'].includes(style.align) ? style.align : 'center';
    const verticalAlign = ['start', 'center', 'end'].includes(style.verticalAlign) ? style.verticalAlign : 'center';
    context.textAlign = align;
    // [DIY导出-文字基线] 画布预览使用 1.18 倍行高和行盒垂直居中；Canvas 的 top
    // 基线会把字形整体上推。改为按实际字形度量计算 alphabetic 基线，导出 PNG 才能与预览对齐。
    context.textBaseline = 'alphabetic';
    if (style.shadowEnabled) {
      context.shadowColor = String(style.shadowColor || '#000000');
      context.shadowOffsetX = Number(style.shadowX) || 0;
      context.shadowOffsetY = Number(style.shadowY) || 0;
      context.shadowBlur = Math.max(0, Number(style.shadowBlur) || 0);
    }
    const lineHeight = Math.max(1, size * 1.18);
    const text = String(component?.text ?? '');
    const lines = text.split(/\r?\n/gu);
    const contentHeight = lineHeight * lines.length;
    const startY = verticalAlign === 'start' ? y
      : verticalAlign === 'end' ? y + height - contentHeight
        : y + (height - contentHeight) / 2;
    const drawX = align === 'left' ? x : align === 'right' ? x + width : x + width / 2;
    const lineBaseline = (line, index) => {
      const metrics = typeof context.measureText === 'function' ? context.measureText(line || ' ') : null;
      const ascent = Number(metrics?.actualBoundingBoxAscent) || size * .8;
      const descent = Number(metrics?.actualBoundingBoxDescent) || size * .2;
      return startY + index * lineHeight + (lineHeight - ascent - descent) / 2 + ascent;
    };
    if (style.strokeEnabled && Number(style.strokeWidth) > 0) {
      context.lineWidth = Number(style.strokeWidth);
      context.strokeStyle = String(style.strokeColor || '#111827');
      lines.forEach((line, index) => context.strokeText(line, drawX, lineBaseline(line, index), width));
    }
    lines.forEach((line, index) => context.fillText(line, drawX, lineBaseline(line, index), width));
    context.shadowColor = 'transparent';
    context.shadowOffsetX = 0;
    context.shadowOffsetY = 0;
    context.shadowBlur = 0;
  }

  function buttonLayers(component, state) {
    const children = Array.isArray(component?.children) ? component.children : [];
    const requestedBaseIndex = Number(component?.baseLayerIndex);
    const baseIndex = Number.isInteger(requestedBaseIndex)
      ? Math.max(0, Math.min(children.length, requestedBaseIndex))
      : 0;
    const base = {
      type: 'button-base',
      image: component?.images?.[state] ?? component?.images?.default ?? null,
      text: component?.texts?.[state] ?? component?.texts?.default ?? null,
    };
    const layers = [...children];
    layers.splice(baseIndex, 0, base);
    return layers;
  }

  async function drawButtonChild(documentRef, context, child, resolveImage, width, height) {
    if (child?.type === '文字') {
      drawText(context, child, Number(child.x) || 0, Number(child.y) || 0,
        Math.max(1, Number(child.width) || width), Math.max(1, Number(child.height) || height));
      return;
    }
    const childImage = await loadImage(documentRef, await resolveImage(child?.image));
    if (!childImage) return;
    const scaleX = Math.max(.01, Number(child.scaleX) || 1);
    const scaleY = Math.max(.01, Number(child.scaleY) || 1);
    const drawWidth = Math.max(1, Number(child.width) || childImage.naturalWidth) * scaleX;
    const drawHeight = Math.max(1, Number(child.height) || childImage.naturalHeight) * scaleY;
    context.drawImage(childImage, Number(child.x) || 0, Number(child.y) || 0, drawWidth, drawHeight);
  }

  function loadImage(documentRef, source) {
    if (!source) return Promise.resolve(null);
    return new Promise((resolve, reject) => {
      const image = documentRef.createElement('img');
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('导出贴图读取失败'));
      image.src = source;
    });
  }

  // resolveImage 接收编辑器资源对象，返回当前会话内可读取的 Object URL / Data URL。
  function createRuntimeTransparentRasterizer({ documentRef = window.document, resolveImage } = {}) {
    if (!documentRef?.createElement || typeof resolveImage !== 'function') throw new Error('透明贴图导出器未就绪');

    async function rasterize(task) {
      // 自定义贴图未指定逻辑尺寸时，必须使用其自然尺寸；旧代码先建 1×1 Canvas 会导致
      // 按钮子图层导出的自定义贴图被压缩成一个像素。
      const taskImage = task.kind === 'image'
        ? await loadImage(documentRef, await resolveImage(task.image))
        : null;
      if (task.kind === 'image' && !taskImage) throw new Error('导出贴图缺少资源');
      // [DIY导出-缩放烘焙] Image(ID) 的缩放必须提前写进 PNG 像素尺寸；运行时只接收 1:1
      // 的贴图，才不会因为原生 DDImage 与自定义贴图的锚点差异产生位置偏移。
      const bakeScaleX = Math.max(.01, Number(task.bakeScaleX) || 1);
      const bakeScaleY = Math.max(.01, Number(task.bakeScaleY) || 1);
      const width = toCanvasSize((task.width ?? task.shapeDefinition?.width ?? task.text?.style?.size ?? taskImage?.naturalWidth ?? 1) * bakeScaleX);
      const height = toCanvasSize((task.height ?? task.shapeDefinition?.height ?? task.text?.style?.size ?? taskImage?.naturalHeight ?? 1) * bakeScaleY);
      const canvas = createCanvas(documentRef, width, height);
      const context = canvas.getContext('2d');
      if (!context) throw new Error('浏览器不支持 Canvas 导出');
      if (task.kind === 'shape') drawShape(context, task.shapeDefinition, width, height);
      else if (task.kind === 'text') drawText(context, task.text, 0, 0, width, height);
      else if (task.kind === 'image') {
        context.drawImage(taskImage, 0, 0, width, height);
      } else if (task.kind === 'button-state') {
        const component = task.component ?? {};
        // children 的数组由下至上保存；把主节点插入 baseLayerIndex 后按数组顺序绘制，
        // 便能与按钮编辑器、画布预览共享同一图层语义。
        for (const layer of buttonLayers(component, task.state)) {
          if (layer.type === 'button-base') {
            const image = await loadImage(documentRef, await resolveImage(layer.image));
            if (image) context.drawImage(image, 0, 0, width, height);
            if (layer.text) drawText(context, layer.text, 0, 0, width, height);
          } else if (!layer.disabledOnly) {
            await drawButtonChild(documentRef, context, layer, resolveImage, width, height);
          }
        }
      } else throw new Error(`未知透明贴图任务：${task.kind}`);
      return Object.freeze({ id: task.id, fileName: task.fileName, blob: await canvasBlob(canvas) });
    }

    return Object.freeze({ rasterize });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createRuntimeTransparentRasterizer });
})();
