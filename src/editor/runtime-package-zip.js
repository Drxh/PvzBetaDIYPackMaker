(() => {
  // [DIY导出-ZIP] 使用标准 ZIP Store 容器封装 JSON 与 PNG；不引入外部 CDN 或 DLL 构建依赖。
  const encoder = new TextEncoder();

  function crc32(bytes) {
    let value = 0xffffffff;
    for (const byte of bytes) {
      value ^= byte;
      for (let bit = 0; bit < 8; bit += 1) value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0);
    }
    return (value ^ 0xffffffff) >>> 0;
  }

  function u16(value) { return [value & 0xff, (value >>> 8) & 0xff]; }
  function u32(value) { return [value & 0xff, (value >>> 8) & 0xff, (value >>> 16) & 0xff, (value >>> 24) & 0xff]; }
  function concat(parts) {
    const size = parts.reduce((total, part) => total + part.length, 0);
    const output = new Uint8Array(size);
    let offset = 0;
    parts.forEach((part) => { output.set(part, offset); offset += part.length; });
    return output;
  }

  async function toBytes(value) {
    if (typeof value === 'string') return encoder.encode(value);
    if (value instanceof Uint8Array) return value;
    if (value instanceof Blob) return new Uint8Array(await value.arrayBuffer());
    throw new Error('ZIP 条目必须是文本、字节或 Blob');
  }

  async function buildRuntimePackageZip(entries) {
    const normalized = [];
    let offset = 0;
    for (const entry of entries ?? []) {
      const name = String(entry?.name ?? '').replace(/^[/\\]+/u, '');
      if (!name || name.includes('..') || /[\\]/u.test(name)) throw new Error('ZIP 条目名称无效');
      const nameBytes = encoder.encode(name);
      const bytes = await toBytes(entry.data);
      const checksum = crc32(bytes);
      const local = concat([new Uint8Array([...u32(0x04034b50), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(checksum), ...u32(bytes.length), ...u32(bytes.length), ...u16(nameBytes.length), ...u16(0)]), nameBytes, bytes]);
      normalized.push({ nameBytes, bytes, checksum, offset, local });
      offset += local.length;
    }
    const localBytes = concat(normalized.map((entry) => entry.local));
    const centralBytes = concat(normalized.map((entry) => concat([new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(entry.checksum), ...u32(entry.bytes.length), ...u32(entry.bytes.length), ...u16(entry.nameBytes.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(entry.offset)]), entry.nameBytes])));
    const trailer = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(normalized.length), ...u16(normalized.length), ...u32(centralBytes.length), ...u32(localBytes.length), ...u16(0)]);
    return new Blob([localBytes, centralBytes, trailer], { type: 'application/zip' });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { buildRuntimePackageZip });
})();
