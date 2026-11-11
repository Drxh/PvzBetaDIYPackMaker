(() => {
function readAttribute(element, name) {
  return element.getAttribute(name) ?? '';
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

    images.set(`${currentPrefix}${id}`, Object.freeze({
      id: `${currentPrefix}${id}`,
      path,
      folder: currentPath,
    }));
  }

  return images;
}

window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { parseResourceManifest });
})();
