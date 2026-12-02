(() => {
function readAttribute(element, name) {
  return element.getAttribute(name) ?? '';
}

// XML DOM 在部分浏览器中不提供 Element.closest；手动向上查找 Resources，
// 确保解析本地 resources.xml 时稳定取得 DelayLoad 资源组。
function findResourceGroup(element) {
  let current = element;
  while (current) {
    if (current.tagName === 'Resources') return readAttribute(current, 'id').trim() || null;
    current = current.parentElement;
  }
  return null;
}

function parseResourceManifest(xmlText) {
  const documentNode = new DOMParser().parseFromString(xmlText, 'application/xml');
  if (documentNode.querySelector('parsererror')) {
    throw new Error('resources.xml 不是有效 XML。');
  }

  const images = new Map();
  let currentPath = '';
  let currentPrefix = '';

  for (const element of documentNode.querySelectorAll('SetDefaults, Image')) {
    if (element.tagName === 'SetDefaults') {
      currentPath = readAttribute(element, 'path');
      currentPrefix = readAttribute(element, 'idprefix');
      continue;
    }

    const id = readAttribute(element, 'id');
    const path = readAttribute(element, 'path');
    if (!id || !path) continue;

    // [DIY导出-原生资源组] DDImage 地址不会自动触发游戏的 DelayLoad；保留它
    // 所属 Resources 组，供导出的 DLL 在进入 Intro 前主动加载。
    const resourceGroup = findResourceGroup(element);
    images.set(`${currentPrefix}${id}`, Object.freeze({
      id: `${currentPrefix}${id}`,
      path,
      folder: currentPath,
      resourceGroup,
    }));
  }

  return images;
}

window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { parseResourceManifest });
})();
