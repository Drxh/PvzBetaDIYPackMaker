(() => {
  // [DIY新增-条件编译校验器-词法与语法] 只实现条件体已声明的操作符、优先级和变量引用规则，不扩展节点或 JSON 结构。
  const OPERATORS = Object.freeze(['&&', '||', '==', '!=', '>=', '<=', '>', '<', '!', '+', '-', '*', '/', '(', ')']);
  const COMPARISON_OPERATORS = new Set(['>', '>=', '<', '<=', '==', '!=']);
  const TOKEN_BOUNDARY = /[\s()!+*/<>\-= &|]/;
  const PREFIX_PATTERN = /^(Save|Data|Config)\./i;
  const NUMBER_PATTERN = /^(?:\d+(?:\.\d+)?|\.\d+)/;

  // [DIY新增-条件编译校验器-错误定位] 统一携带原始表达式中的零基偏移，供界面显示准确字符位置。
  class ConditionValidationError extends Error {
    constructor(message, offset = 0) {
      super(message);
      this.name = 'ConditionValidationError';
      this.offset = offset;
    }
  }

  // [DIY新增-条件编译校验器-变量索引] 每次校验从现有 Save/Data/Config 变量库构建索引，前缀忽略大小写、变量名精确匹配。
  function buildVariableCandidates(variableGroups) {
    return (Array.isArray(variableGroups) ? variableGroups : [])
      .filter((group) => ['save', 'data', 'config'].includes(String(group?.scope ?? '').toLowerCase()))
      .flatMap((group) => (Array.isArray(group.entries) ? group.entries : []).map((entry) => ({
        scope: String(group.scope),
        name: String(entry?.name ?? ''),
        type: String(entry?.type ?? ''),
        reference: `${group.scope}.${String(entry?.name ?? '')}`,
      })))
      .filter((entry) => entry.name.length > 0)
      .sort((left, right) => right.reference.length - left.reference.length);
  }

  // [DIY新增-条件编译校验器-边界判断] 只有空白或语法分隔符才能结束一个完整变量名，避免短变量吞掉长变量前缀。
  function isTokenBoundary(character) {
    return character === undefined || character === '' || TOKEN_BOUNDARY.test(character);
  }

  // [DIY新增-条件编译校验器-变量匹配] 在当前位置按最长完整引用匹配，保留变量名大小写敏感语义。
  function matchVariableReference(source, offset, candidates) {
    for (const candidate of candidates) {
      const prefix = `${candidate.scope}.`;
      if (source.slice(offset, offset + prefix.length).toLowerCase() !== prefix.toLowerCase()) continue;
      const nameStart = offset + prefix.length;
      const nameEnd = nameStart + candidate.name.length;
      if (source.slice(nameStart, nameEnd) !== candidate.name) continue;
      if (!isTokenBoundary(source[nameEnd])) continue;
      return { candidate, end: nameEnd };
    }
    return null;
  }

  // [DIY新增-条件编译校验器-未知标识符定位] 将未知变量完整截取到下一个语法边界，错误指向变量开头。
  function readUnknownToken(source, offset) {
    let end = offset;
    while (end < source.length && !isTokenBoundary(source[end]) && source[end] !== '"' && source[end] !== "'") end += 1;
    return { value: source.slice(offset, end), end };
  }

  // [DIY新增-条件编译校验器-词法分析] 识别数值、布尔字面量、现有变量和白名单运算符；其余字符立即报错。
  function tokenizeCondition(source, candidates) {
    const tokens = [];
    let offset = 0;
    while (offset < source.length) {
      if (/\s/.test(source[offset])) {
        offset += 1;
        continue;
      }

      if (source[offset] === '"' || source[offset] === "'") {
        throw new ConditionValidationError('不支持字符串或引号文本', offset);
      }
      if (source.startsWith('===', offset)) {
        throw new ConditionValidationError('不支持 ===，相等比较请使用 ==', offset);
      }
      if (source.startsWith('!==', offset)) {
        throw new ConditionValidationError('不支持 !==，不等比较请使用 !=', offset);
      }
      if (source[offset] === '&' && !source.startsWith('&&', offset)) {
        throw new ConditionValidationError('不支持单独的 &，逻辑与请使用 &&', offset);
      }
      if (source[offset] === '|' && !source.startsWith('||', offset)) {
        throw new ConditionValidationError('不支持单独的 |，逻辑或请使用 ||', offset);
      }
      if (source[offset] === '=' && !source.startsWith('==', offset)) {
        throw new ConditionValidationError('不支持单独的 = 或赋值，比较请使用 ==', offset);
      }

      const variableMatch = matchVariableReference(source, offset, candidates);
      if (variableMatch) {
        tokens.push({
          kind: 'variable',
          value: variableMatch.candidate.reference,
          variable: variableMatch.candidate,
          offset,
          end: variableMatch.end,
        });
        offset = variableMatch.end;
        continue;
      }

      const prefixMatch = source.slice(offset).match(PREFIX_PATTERN);
      if (prefixMatch) {
        const prefixLength = prefixMatch[0].length;
        const unknown = readUnknownToken(source, offset);
        if (unknown.value.length === prefixLength) {
          throw new ConditionValidationError(`变量前缀 ${prefixMatch[0]} 后缺少变量名`, offset);
        }
        throw new ConditionValidationError(`变量 ${unknown.value} 不存在于当前变量库`, offset);
      }

      if (source.startsWith('true', offset) && isTokenBoundary(source[offset + 4])) {
        tokens.push({ kind: 'boolean', value: true, offset, end: offset + 4 });
        offset += 4;
        continue;
      }
      if (source.startsWith('false', offset) && isTokenBoundary(source[offset + 5])) {
        tokens.push({ kind: 'boolean', value: false, offset, end: offset + 5 });
        offset += 5;
        continue;
      }

      const numberMatch = source.slice(offset).match(NUMBER_PATTERN);
      if (numberMatch) {
        const value = Number(numberMatch[0]);
        if (!Number.isFinite(value)) {
          throw new ConditionValidationError(`数值 ${numberMatch[0]} 不是有限数字`, offset);
        }
        tokens.push({ kind: 'number', value, raw: numberMatch[0], offset, end: offset + numberMatch[0].length });
        offset += numberMatch[0].length;
        continue;
      }

      const operator = OPERATORS.find((item) => source.startsWith(item, offset));
      if (operator) {
        tokens.push({ kind: 'operator', value: operator, offset, end: offset + operator.length });
        offset += operator.length;
        continue;
      }

      const unknown = readUnknownToken(source, offset);
      if (unknown.value && /^(?:true|false)$/i.test(unknown.value)) {
        throw new ConditionValidationError('布尔字面量必须使用小写 true 或 false', offset);
      }
      if (unknown.value) {
        throw new ConditionValidationError(`无法识别 ${unknown.value}；变量必须引用现有的 Save./Data./Config. 变量`, offset);
      }
      throw new ConditionValidationError(`不支持的符号 ${source[offset]}`, offset);
    }
    return tokens;
  }

  // [DIY新增-条件编译校验器-类型节点] 统一创建带有 bool/number 类型的 AST 节点，供后续语义检查与结果返回。
  function createNode(kind, valueType, fields = {}) {
    return { kind, valueType, ...fields };
  }

  // [DIY新增-条件编译校验器-常量算术] 只折叠可静态确定的数值子表达式，以便提前发现除零和非有限结果。
  function foldNumericOperation(operator, left, right, operatorOffset) {
    if (operator === '/' && right.constant && right.constantValue === 0) {
      throw new ConditionValidationError('除数为 0，不能执行除法', operatorOffset);
    }
    if (!left.constant || !right.constant) return { constant: false, constantValue: undefined };
    let value;
    if (operator === '+') value = left.constantValue + right.constantValue;
    else if (operator === '-') value = left.constantValue - right.constantValue;
    else if (operator === '*') value = left.constantValue * right.constantValue;
    else value = left.constantValue / right.constantValue;
    if (!Number.isFinite(value)) {
      throw new ConditionValidationError(`运算 ${left.constantValue} ${operator} ${right.constantValue} 的结果不是有限数字`, operatorOffset);
    }
    return { constant: true, constantValue: value };
  }

  // [DIY新增-条件编译校验器-递归下降解析] 按括号、一元、乘除、加减、比较、&&、|| 的固定优先级解析并执行类型检查。
  function parseTokens(source, tokens) {
    let index = 0;
    const peek = () => tokens[index] ?? null;
    const consume = (value) => {
      if (peek()?.value !== value) return null;
      return tokens[index++];
    };
    const isComparison = (value) => COMPARISON_OPERATORS.has(value);

    function parsePrimary() {
      const token = peek();
      if (!token) throw new ConditionValidationError('表达式缺少操作数', source.length);
      if (consume('(')) {
        if (peek()?.value === ')') throw new ConditionValidationError('括号内缺少表达式', peek().offset);
        const node = parseOr();
        if (!consume(')')) throw new ConditionValidationError('括号不匹配，缺少右括号 )', source.length);
        return node;
      }
      if (token.kind === 'number') {
        index += 1;
        return createNode('literal', 'number', { value: token.value, constant: true, constantValue: token.value, offset: token.offset });
      }
      if (token.kind === 'boolean') {
        index += 1;
        return createNode('literal', 'bool', { value: token.value, constant: true, constantValue: token.value, offset: token.offset });
      }
      if (token.kind === 'variable') {
        index += 1;
        const variableType = token.variable.type;
        if (variableType === 'string' || variableType === 'const') {
          throw new ConditionValidationError(`变量 ${token.value} 的类型为 ${variableType}，不能用于条件表达式`, token.offset);
        }
        if (variableType !== 'int' && variableType !== 'float' && variableType !== 'bool') {
          throw new ConditionValidationError(`变量 ${token.value} 的类型 ${variableType || '未知'} 不支持条件运算`, token.offset);
        }
        return createNode('reference', variableType === 'bool' ? 'bool' : 'number', {
          value: token.value,
          variableType,
          constant: false,
          offset: token.offset,
        });
      }
      if (token.value === ')') throw new ConditionValidationError('此处没有可匹配的左括号 (', token.offset);
      if (token.kind === 'operator') throw new ConditionValidationError(`运算符 ${token.value} 前缺少操作数`, token.offset);
      throw new ConditionValidationError(`此处无法使用 ${String(token.value)}`, token.offset);
    }

    function parseUnary() {
      const token = peek();
      if (token && ['!', '+', '-'].includes(token.value)) {
        index += 1;
        const value = parseUnary();
        if (token.value === '!') {
          return createNode('unary', 'bool', {
            operator: token.value,
            value,
            constant: value.constant,
            constantValue: value.constant ? !(value.valueType === 'number' ? value.constantValue !== 0 : value.constantValue) : undefined,
            offset: token.offset,
          });
        }
        if (value.valueType !== 'number') {
          throw new ConditionValidationError(`一元 ${token.value} 只能用于数值，当前操作数为 bool`, token.offset);
        }
        const folded = value.constant
          ? { constant: true, constantValue: token.value === '-' ? -value.constantValue : value.constantValue }
          : { constant: false, constantValue: undefined };
        if (folded.constant && !Number.isFinite(folded.constantValue)) {
          throw new ConditionValidationError(`一元 ${token.value} 运算结果不是有限数字`, token.offset);
        }
        return createNode('unary', 'number', { operator: token.value, value, ...folded, offset: token.offset });
      }
      return parsePrimary();
    }

    function parseMultiplicative() {
      let left = parseUnary();
      while (peek() && ['*', '/'].includes(peek().value)) {
        const token = tokens[index++];
        const right = parseUnary();
        if (left.valueType !== 'number' || right.valueType !== 'number') {
          throw new ConditionValidationError(`算术运算符 ${token.value} 两侧必须是数值，不能使用 bool`, token.offset);
        }
        const folded = foldNumericOperation(token.value, left, right, token.offset);
        left = createNode('binary', 'number', { operator: token.value, left, right, ...folded, offset: token.offset });
      }
      return left;
    }

    function parseAdditive() {
      let left = parseMultiplicative();
      while (peek() && ['+', '-'].includes(peek().value)) {
        const token = tokens[index++];
        const right = parseMultiplicative();
        if (left.valueType !== 'number' || right.valueType !== 'number') {
          throw new ConditionValidationError(`算术运算符 ${token.value} 两侧必须是数值，不能使用 bool`, token.offset);
        }
        const folded = foldNumericOperation(token.value, left, right, token.offset);
        left = createNode('binary', 'number', { operator: token.value, left, right, ...folded, offset: token.offset });
      }
      return left;
    }

    function parseComparison() {
      let left = parseAdditive();
      if (!peek() || !isComparison(peek().value)) return left;
      const token = tokens[index++];
      const right = parseAdditive();
      if ((left.valueType === 'bool' || right.valueType === 'bool') && !['==', '!='].includes(token.value)) {
        throw new ConditionValidationError(`比较两侧只要包含 bool，就只能使用 == 或 !=；当前为 ${token.value}`, token.offset);
      }
      if (peek() && isComparison(peek().value)) {
        throw new ConditionValidationError('一次比较只能使用一个比较运算符，不能连续比较', peek().offset);
      }
      return createNode('binary', 'bool', { operator: token.value, left, right, constant: false, offset: token.offset });
    }

    function parseAnd() {
      let left = parseComparison();
      while (consume('&&')) {
        const token = tokens[index - 1];
        const right = parseComparison();
        left = createNode('binary', 'bool', { operator: token.value, left, right, constant: false, offset: token.offset });
      }
      return left;
    }

    function parseOr() {
      let left = parseAnd();
      while (consume('||')) {
        const token = tokens[index - 1];
        const right = parseAnd();
        left = createNode('binary', 'bool', { operator: token.value, left, right, constant: false, offset: token.offset });
      }
      return left;
    }

    const tree = parseOr();
    if (index < tokens.length) {
      const token = tokens[index];
      if (token.value === ')') throw new ConditionValidationError('多余的右括号 )', token.offset);
      if (token.value === '(') throw new ConditionValidationError('两个值之间缺少运算符；不支持函数调用', token.offset);
      throw new ConditionValidationError(`表达式末尾存在多余内容 ${String(token.value)}，请检查是否缺少运算符`, token.offset);
    }
    return tree;
  }

  // [DIY新增-条件编译校验器-公开接口] 返回校验状态、具体原因、零基错误偏移和推导类型，供编辑器与静态测试复用。
  function validateConditionExpression(expression, variableGroups = []) {
    const source = String(expression ?? '');
    if (!source.trim()) {
      return { valid: false, message: '条件表达式不能为空', errorOffset: 0, type: null, ast: null };
    }
    try {
      const candidates = buildVariableCandidates(variableGroups);
      const tokens = tokenizeCondition(source, candidates);
      const ast = parseTokens(source, tokens);
      return { valid: true, message: '条件语法正确', errorOffset: null, type: ast.valueType, ast };
    } catch (error) {
      if (error instanceof ConditionValidationError) {
        return { valid: false, message: error.message, errorOffset: error.offset, type: null, ast: null };
      }
      return { valid: false, message: `条件解析失败：${error?.message ?? String(error)}`, errorOffset: 0, type: null, ast: null };
    }
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { validateConditionExpression });
})();
