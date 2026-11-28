(() => {
  // [DIY预留-βdiy文件校验] 此模块只验证已由用户确认的 DWORD 开关区域；不能据此断言文件已完整通过 βdiy 格式识别。
  // 不按扩展名判断，短文件缺失部分沿用读取器约定视为 00；后续新增规则必须先确认运行地址到文件偏移的映射。
  const DIY_FILE_MAX_BYTES = 0x20000;
  const ALLOWED_BOOLEAN_VALUES = new Set([0, 1]);

  const VALIDATION_RULES = Object.freeze([
    {
      name: '出怪开关',
      addresses: Object.freeze(Array.from({ length: 33 }, (_, index) => 0x7B4000 + index * 4)),
      maximumValue: 0x64,
    },
    {
      name: '植物功能开关',
      addresses: Object.freeze(Array.from({ length: 15 }, (_, index) => 0x700200 + index * 4)),
      allowedValues: ALLOWED_BOOLEAN_VALUES,
    },
    {
      name: '关卡功能开关',
      // 用户截图中明确给出的四项；不要把后续的倍率、文本等非布尔字段并入此规则。
      addresses: Object.freeze([0x7B40FC, 0x7B4102, 0x7B4108, 0x7B410E]),
      allowedValues: ALLOWED_BOOLEAN_VALUES,
    },
  ]);

  function toBytes(source) {
    if (source instanceof Uint8Array) return source;
    if (source instanceof ArrayBuffer) return new Uint8Array(source);
    if (ArrayBuffer.isView(source)) return new Uint8Array(source.buffer, source.byteOffset, source.byteLength);
    return null;
  }

  // [DIY预留-运行地址映射] 7B4000–7B44FF 映射文件 0000–04FF；700000–700FFF 映射文件 0500–14FF。
  function diyAddressToFileOffset(address) {
    if (address >= 0x7B4000 && address < 0x7B4500) return address - 0x7B4000;
    if (address >= 0x700000 && address < 0x701000) return 0x500 + (address - 0x700000);
    return null;
  }

  // [DIY预留-短文件零填充] 与现有 βdiy 读取器一致，超出实际文件尾部的 DWORD 按全零读取。
  function readDwordOrZero(bytes, fileOffset) {
    if (fileOffset + 4 > bytes.byteLength) return 0;
    return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(fileOffset, true);
  }

  function invalid(message, detail = null) {
    return { valid: false, message, detail };
  }

  function validateBetaDiyBytes(source) {
    const bytes = toBytes(source);
    if (bytes === null) return invalid('无法读取 βdiy 二进制数据');
    if (bytes.byteLength > DIY_FILE_MAX_BYTES) {
      return invalid(`文件超过 βdiy 预留上限 0x${DIY_FILE_MAX_BYTES.toString(16).toUpperCase()}`, {
        byteLength: bytes.byteLength,
        maximumByteLength: DIY_FILE_MAX_BYTES,
      });
    }

    for (const rule of VALIDATION_RULES) {
      for (const address of rule.addresses) {
        const fileOffset = diyAddressToFileOffset(address);
        if (fileOffset === null) return invalid('校验规则包含未映射的 DIY 地址', { rule: rule.name, address });
        const value = readDwordOrZero(bytes, fileOffset);
        const violatesRule = rule.allowedValues
          ? !rule.allowedValues.has(value)
          : value > rule.maximumValue;
        if (violatesRule) {
          const requirement = rule.allowedValues ? '非 0/1 的 int 值' : `大于 0x${rule.maximumValue.toString(16).toUpperCase()} 的 int 值`;
          return invalid(`${rule.name}存在${requirement}`, {
            rule: rule.name,
            address,
            fileOffset,
            value,
          });
        }
      }
    }

    return {
      valid: true,
      message: '已通过当前 βdiy 预留开关校验',
      checkedRules: VALIDATION_RULES.map((rule) => rule.name),
    };
  }

  async function validateBetaDiyFile(file) {
    if (file === null || typeof file?.arrayBuffer !== 'function') return invalid('请选择可读取的文件');
    return validateBetaDiyBytes(await file.arrayBuffer());
  }

  window.PvzBetaDIYMaker = window.PvzBetaDIYMaker || {};
  window.PvzBetaDIYMaker.validateBetaDiyBytes = validateBetaDiyBytes;
  window.PvzBetaDIYMaker.validateBetaDiyFile = validateBetaDiyFile;
  window.PvzBetaDIYMaker.diyAddressToFileOffset = diyAddressToFileOffset;
})();
