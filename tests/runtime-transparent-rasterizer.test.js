// [DIY导出-静态测试] 用最小 Canvas 替身验证按钮 PNG 按制作器图层顺序合成。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

function createFakeDocument(draws, canvases = []) {
  const textBaselines = [];
  const context = {
    globalAlpha: 1,
    beginPath() {}, rect() {}, ellipse() {}, roundRect() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, stroke() {},
    drawImage(image) { draws.push(image.src); },
    fillText(_text, _x, y) { textBaselines.push(y); }, strokeText(_text, _x, y) { textBaselines.push(y); },
    save() {}, restore() {}, translate() {},
  };
  return {
    textBaselines,
    createElement(kind) {
      if (kind === 'canvas') {
        const canvas = {
        getContext: () => context,
        toBlob: (callback) => callback(new Blob(['png'], { type: 'image/png' })),
        };
        canvases.push(canvas);
        return canvas;
      }
      if (kind === 'img') {
        const image = { naturalWidth: 10, naturalHeight: 10, onload: null, onerror: null };
        Object.defineProperty(image, 'src', { set(value) { image._src = value; queueMicrotask(() => image.onload?.()); }, get() { return image._src; } });
        return image;
      }
      throw new Error(`unexpected element ${kind}`);
    },
  };
}

function loadRasterizer(documentRef) {
  const context = { window: { document: documentRef }, Math, Number, String, Promise, Error, Blob };
  context.window.PvzBetaDIYMaker = {};
  const source = fs.readFileSync(path.resolve(__dirname, '../src/editor/runtime-transparent-rasterizer.js'), 'utf8');
  vm.runInNewContext(source, context, { filename: 'runtime-transparent-rasterizer.js' });
  return context.window.PvzBetaDIYMaker.createRuntimeTransparentRasterizer;
}

test('按钮状态 PNG 按 baseLayerIndex 合成子贴图，不会把文字或贴图压到错误层级', async () => {
  const draws = [];
  const documentRef = createFakeDocument(draws);
  const createRuntimeTransparentRasterizer = loadRasterizer(documentRef);
  const rasterizer = createRuntimeTransparentRasterizer({ documentRef, resolveImage: async (image) => image?.resourceId ?? null });
  await rasterizer.rasterize({
    id: 30000, fileName: 'images/30000.png', kind: 'button-state', state: 'default', width: 80, height: 30,
    component: {
      baseLayerIndex: 1,
      images: { default: { resourceId: 'base' } }, texts: {},
      children: [
        { type: '贴图', image: { resourceId: 'under' }, x: 0, y: 0 },
        { type: '贴图', image: { resourceId: 'over' }, x: 1, y: 1 },
      ],
    },
  });
  assert.equal(JSON.stringify(draws), JSON.stringify(['under', 'base', 'over']));
});

test('文字 PNG 使用字形基线居中，不沿用会整体上移的 top 基线', async () => {
  const draws = [];
  const documentRef = createFakeDocument(draws);
  const createRuntimeTransparentRasterizer = loadRasterizer(documentRef);
  const rasterizer = createRuntimeTransparentRasterizer({ documentRef, resolveImage: async () => null });
  await rasterizer.rasterize({
    id: 30001, fileName: 'images/30001.png', kind: 'text', width: 100, height: 40,
    text: { text: '文字', style: { size: 20, verticalAlign: 'center' } },
  });
  assert.equal(documentRef.textBaselines.length, 1);
  assert.ok(documentRef.textBaselines[0] > 20, '应记录 alphabetic 基线而非居中行盒顶部');
});

test('缩放烘焙会直接扩大导出的 PNG 尺寸，避免运行时再次缩放', async () => {
  const draws = [];
  const canvases = [];
  const documentRef = createFakeDocument(draws, canvases);
  const createRuntimeTransparentRasterizer = loadRasterizer(documentRef);
  const rasterizer = createRuntimeTransparentRasterizer({ documentRef, resolveImage: async () => 'custom' });
  await rasterizer.rasterize({
    id: 30002, fileName: 'images/30002.png', kind: 'image', width: 20, height: 10, bakeScaleX: 1.5, bakeScaleY: 2,
    image: { source: 'custom', resourceId: 'custom' },
  });
  assert.equal(canvases[0].width, 30);
  assert.equal(canvases[0].height, 20);
});
