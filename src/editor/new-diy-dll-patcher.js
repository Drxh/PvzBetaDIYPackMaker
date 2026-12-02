// [DIY打包-DLL 资源替换] 基于内置 NewDIYDLL 模板复制最小资源目录树，
// 再按实际 JSON / PNG 大小写入末尾 .pvrsc；不为每个 DLL 固定预留空白资源槽。
(() => {
  const RESOURCE_TYPE_MANIFEST = 'PVZMOD_INFO';
  const RESOURCE_TYPE_METADATA = 'DIY_PACKAGE_METADATA';
  const RESOURCE_TYPE_JSON = 10; // RT_RCDATA，ID #3
  const RESOURCE_TYPE_IMAGES = 10; // RT_RCDATA，ID #4
  const RESOURCE_TYPE_THUMBNAIL = 10; // RT_RCDATA，ID #5（80×70 关卡图标）

  function readU16(bytes, offset) { return bytes[offset] | (bytes[offset + 1] << 8); }
  function readU32(bytes, offset) {
    return (bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16) | (bytes[offset + 3] << 24)) >>> 0;
  }
  function writeU16(bytes, offset, value) {
    bytes[offset] = value & 0xff;
    bytes[offset + 1] = (value >>> 8) & 0xff;
  }
  function writeU32(bytes, offset, value) {
    bytes[offset] = value & 0xff;
    bytes[offset + 1] = (value >>> 8) & 0xff;
    bytes[offset + 2] = (value >>> 16) & 0xff;
    bytes[offset + 3] = (value >>> 24) & 0xff;
  }
  function align(value, boundary) { return Math.ceil(value / boundary) * boundary; }

  function parsePe(bytes) {
    if (readU16(bytes, 0) !== 0x5a4d) throw new Error('DLL 模板不是有效的 MZ 文件。');
    const peOffset = readU32(bytes, 0x3c);
    if (readU32(bytes, peOffset) !== 0x00004550) throw new Error('DLL 模板缺少 PE 头。');
    const sectionCount = readU16(bytes, peOffset + 6);
    const optionalSize = readU16(bytes, peOffset + 20);
    const optionalOffset = peOffset + 24;
    if (readU16(bytes, optionalOffset) !== 0x10b) throw new Error('仅支持 32 位 NewDIYDLL 模板。');
    const resourceDirectoryOffset = optionalOffset + 96 + 16;
    const resourceRva = readU32(bytes, resourceDirectoryOffset);
    const resourceSize = readU32(bytes, resourceDirectoryOffset + 4);
    const sectionAlignment = readU32(bytes, optionalOffset + 32);
    const fileAlignment = readU32(bytes, optionalOffset + 36);
    const sectionOffset = optionalOffset + optionalSize;
    const sections = [];
    for (let index = 0; index < sectionCount; index += 1) {
      const offset = sectionOffset + index * 40;
      const name = new TextDecoder().decode(bytes.subarray(offset, offset + 8)).replace(/\0+$/u, '');
      sections.push({ headerOffset: offset,
        name,
        virtualSize: readU32(bytes, offset + 8),
        virtualAddress: readU32(bytes, offset + 12),
        rawSize: readU32(bytes, offset + 16),
        rawOffset: readU32(bytes, offset + 20),
      });
    }
    const rvaToOffset = (rva) => {
      const section = sections.find((item) => rva >= item.virtualAddress && rva < item.virtualAddress + Math.max(item.virtualSize, item.rawSize));
      if (!section) throw new Error('DLL 模板的资源目录地址无效。');
      return section.rawOffset + (rva - section.virtualAddress);
    };
    const offsetToRva = (offset) => {
      const section = sections.find((item) => offset >= item.rawOffset && offset < item.rawOffset + item.rawSize);
      if (!section) throw new Error('DLL 模板的数据节地址无效。');
      return section.virtualAddress + (offset - section.rawOffset);
    };
    return { peOffset, optionalOffset, sectionOffset, sectionCount, sections,
      resourceDirectoryOffset, resourceRva, resourceSize, resourceOffset: rvaToOffset(resourceRva),
      rvaToOffset, offsetToRva, sectionAlignment, fileAlignment };
  }

  function resourceString(bytes, resourceOffset, value) {
    const offset = resourceOffset + (value & 0x7fffffff);
    const length = readU16(bytes, offset);
    let result = '';
    for (let index = 0; index < length; index += 1) result += String.fromCharCode(readU16(bytes, offset + 2 + index * 2));
    return result;
  }

  function directoryEntries(bytes, offset) {
    const count = readU16(bytes, offset + 12) + readU16(bytes, offset + 14);
    return Array.from({ length: count }, (_, index) => offset + 16 + index * 8);
  }

  function matchResourceEntry(bytes, resourceOffset, directoryOffset, expected) {
    return directoryEntries(bytes, directoryOffset).find((entry) => {
      const name = readU32(bytes, entry);
      return typeof expected === 'number'
        ? (name & 0x80000000) === 0 && name === expected
        : (name & 0x80000000) !== 0 && resourceString(bytes, resourceOffset, name) === expected;
    }) ?? null;
  }

  function entryTarget(bytes, resourceOffset, entry, expectedDirectory) {
    const value = readU32(bytes, entry + 4);
    const isDirectory = (value & 0x80000000) !== 0;
    if (isDirectory !== expectedDirectory) throw new Error('DLL 模板资源目录结构不匹配。');
    return resourceOffset + (value & 0x7fffffff);
  }

  function findResource(bytes, type, id = 1) {
    const pe = parsePe(bytes);
    const typeEntry = matchResourceEntry(bytes, pe.resourceOffset, pe.resourceOffset, type);
    if (!typeEntry) throw new Error(`DLL 模板缺少 ${type} 资源。`);
    const typeDirectory = entryTarget(bytes, pe.resourceOffset, typeEntry, true);
    const idEntry = matchResourceEntry(bytes, pe.resourceOffset, typeDirectory, id);
    if (!idEntry) throw new Error(`DLL 模板缺少 ${type} #${id} 资源。`);
    const languageDirectory = entryTarget(bytes, pe.resourceOffset, idEntry, true);
    const languageEntry = directoryEntries(bytes, languageDirectory)[0];
    if (languageEntry == null) throw new Error(`DLL 模板缺少 ${type} 的语言资源。`);
    const dataEntryOffset = entryTarget(bytes, pe.resourceOffset, languageEntry, false);
    const dataRva = readU32(bytes, dataEntryOffset);
    const size = readU32(bytes, dataEntryOffset + 4);
    return Object.freeze({ offset: pe.rvaToOffset(dataRva), size, dataEntryOffset, pe });
  }

  // [DIY打包-DLL 动态资源目录] 不可只让旧 .rsrc 的资源项指向节外数据：
  // 部分资源读取器会将该目录判为损坏。这里连同最小资源树一起放入末尾 .pvrsc，
  // 然后把 PE 的资源目录改指向它，使 FindResource / LoadResource 始终读取同一完整目录。
  function rebuildPackageResourceDirectory(bytes, entries) {
    const pe = parsePe(bytes);
    // 模板末尾的 .debug_line 不参与运行时。复用最后一个节可保持 PE 节表的 RVA
    // 升序；不能把较前的 .diybin 节改到最高 RVA，否则 Windows 会拒绝加载 DLL。
    const packageSection = pe.sections.at(-1);
    // COFF 对长节名以 /<字符串表偏移> 存储，浏览器端不需要解析该调试名称；
    // 模板的最后一个节固定只承载调试信息，可安全改作动态资源节。
    if (packageSection == null) throw new Error('DLL 模板缺少末尾动态资源节。');
    const treeLength = Math.min(...entries.map((entry) => entry.resource.offset - pe.resourceOffset));
    if (!Number.isSafeInteger(treeLength) || treeLength <= 0) throw new Error('DLL 模板的资源目录树无效。');
    const payloadStart = align(treeLength, 4);
    const payloadSize = payloadStart + entries.reduce((total, entry) => total + align(entry.data.length, 4), 0);
    const lastRawEnd = Math.max(...pe.sections.map((section) => section.rawOffset + section.rawSize));
    // MinGW 模板可能在最后一个加载节之后附带调试数据；绝不能覆盖该尾部。
    const rawOffset = align(Math.max(lastRawEnd, bytes.length), pe.fileAlignment);
    const virtualAddress = packageSection.virtualAddress;
    const rawSize = align(payloadSize, pe.fileAlignment);
    const virtualSize = payloadSize;
    const output = new Uint8Array(rawOffset + rawSize);
    output.set(bytes);
    output.fill(0, packageSection.headerOffset, packageSection.headerOffset + 8);
    output.set(new TextEncoder().encode('.pvrsc'), packageSection.headerOffset);
    writeU32(output, packageSection.headerOffset + 8, virtualSize);
    writeU32(output, packageSection.headerOffset + 12, virtualAddress);
    writeU32(output, packageSection.headerOffset + 16, rawSize);
    writeU32(output, packageSection.headerOffset + 20, rawOffset);
    writeU32(output, packageSection.headerOffset + 36, 0x40000040); // initialized/read-only data
    const oldContribution = (readU32(bytes, packageSection.headerOffset + 36) & 0x40) !== 0
      ? packageSection.rawSize : 0;
    writeU32(output, pe.optionalOffset + 8,
      readU32(bytes, pe.optionalOffset + 8) - oldContribution + rawSize);
    writeU32(output, pe.optionalOffset + 56, align(virtualAddress + virtualSize, pe.sectionAlignment));
    // 复制目录、语言项、命名字符串与 IMAGE_RESOURCE_DATA_ENTRY；实际数据随后再写入。
    output.set(bytes.subarray(pe.resourceOffset, pe.resourceOffset + treeLength), rawOffset);
    writeU32(output, pe.resourceDirectoryOffset, virtualAddress);
    writeU32(output, pe.resourceDirectoryOffset + 4, payloadSize);
    let cursor = payloadStart;
    entries.forEach((entry) => {
      const dataEntryOffset = rawOffset + (entry.resource.dataEntryOffset - pe.resourceOffset);
      output.set(entry.data, rawOffset + cursor);
      writeU32(output, dataEntryOffset, virtualAddress + cursor);
      writeU32(output, dataEntryOffset + 4, entry.data.length);
      cursor += align(entry.data.length, 4);
    });
    return output;
  }

  // [DIY打包-DLL PNG 包] 与 NewDIYDLL::FindPackageImageBytes 的二进制布局严格一致。
  function buildPackageImageBundle(images = []) {
    const entries = images.map((item) => ({ id: Number(item?.id), data: item?.data instanceof Uint8Array ? item.data : new Uint8Array(item?.data ?? []) }));
    if (entries.length > 0xffff) throw new Error('导出贴图数量超过 DLL 资源包上限。');
    const ids = new Set();
    entries.forEach((entry) => {
      if (!Number.isInteger(entry.id) || entry.id <= 0 || entry.id > 0xffff || !entry.data.length || ids.has(entry.id)) {
        throw new Error('导出贴图资源编号或内容无效。');
      }
      ids.add(entry.id);
    });
    const tableBytes = entries.length * 10;
    const dataStart = 12 + tableBytes;
    const total = dataStart + entries.reduce((sum, entry) => sum + entry.data.length, 0);
    const result = new Uint8Array(total);
    result.set(new TextEncoder().encode('PVZDIMG1'), 0);
    writeU16(result, 8, 1);
    writeU16(result, 10, entries.length);
    let cursor = dataStart;
    entries.forEach((entry, index) => {
      const tableOffset = 12 + index * 10;
      writeU16(result, tableOffset, entry.id);
      writeU32(result, tableOffset + 2, cursor);
      writeU32(result, tableOffset + 6, entry.data.length);
      result.set(entry.data, cursor);
      cursor += entry.data.length;
    });
    return result;
  }

  function buildManifest({ modId, author, version }) {
    return [
      'Magic=PVZMOD',
      `ModID=${modId}`,
      `Version=${version || 'v0.0.1'}`,
      `Author=${author}`,
      'Dependencies=com.drxh.pvz_beta_hook;cn.pvzbeta.extra_diy_list',
      'Claims=NewDIYPackage',
      'LoadPriority=300',
      '',
    ].join('\r\n');
  }

  function buildPackageMetadata({ packageName, author, version, description }) {
    return [
      `Name=${packageName}`,
      `Author=${author}`,
      `Version=${version || 'v0.0.1'}`,
      `Description=${description || '未知简介'}`,
      '',
    ].join('\r\n');
  }

  function patchNewDiyDllTemplate(templateBuffer, { packageName, author, version, description, modId, runtimeJson, images = [], thumbnail = null }) {
    const bytes = new Uint8Array(templateBuffer.slice(0));
    if (!/^[A-Za-z0-9._-]+$/.test(modId)) throw new Error('包标识符包含不允许的字符。');
    const encoder = new TextEncoder();
    const entries = [
      { resource: findResource(bytes, RESOURCE_TYPE_MANIFEST, 1), data: encoder.encode(`${buildManifest({ modId, author, version })}\0`) },
      { resource: findResource(bytes, RESOURCE_TYPE_METADATA, 2), data: encoder.encode(`${buildPackageMetadata({ packageName, author, version, description })}\0`) },
      { resource: findResource(bytes, RESOURCE_TYPE_JSON, 3), data: encoder.encode(`${runtimeJson}\0`) },
      { resource: findResource(bytes, RESOURCE_TYPE_IMAGES, 4), data: buildPackageImageBundle(images) },
      // 无图标时保留一个非 PNG 占位字节；运行时会自动回退 ExtraDIYList 默认缩略图。
      { resource: findResource(bytes, RESOURCE_TYPE_THUMBNAIL, 5), data: thumbnail instanceof Uint8Array && thumbnail.length ? thumbnail : new Uint8Array([0]) },
    ];
    return rebuildPackageResourceDirectory(bytes, entries).buffer;
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, {
    patchNewDiyDllTemplate,
    findNewDiyDllResource: findResource,
    buildNewDiyDllImageBundle: buildPackageImageBundle,
  });
})();
