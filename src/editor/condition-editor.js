(() => {
  /*
   * [DIY停用-旧条件语法解析器]
   * 原 TOKEN_PATTERN / tokenize / parseConditionExpression 仅做词法与括号检查，
   * 不检查变量是否存在、变量类型、bool 算术、比较类型和除零；现已由独立的
   * src/editor/condition-validator.js 统一负责。旧实现保留在注释中，便于回滚定位。
  // 旧解析器没有完整类型检查；当前语法以本项目条件编译校验器的白名单规则为准。
  const TOKEN_PATTERN = /\s*(?:(\&\&|\|\||==|!=|>=|<=|>|<|!|\+|-|\*|\/|\(|\))|([A-Za-z_][\w.]*)|(\d+(?:\.\d+)?))/gy;

  function tokenize(expression) {
    const source = String(expression ?? '').trim();
    const tokens = [];
    let cursor = 0;
    while (cursor < source.length) {
      TOKEN_PATTERN.lastIndex = cursor;
      const match = TOKEN_PATTERN.exec(source);
      if (!match) return { tokens: [], error: `第 ${cursor + 1} 个字符无法解析` };
      const [, operator, identifier, number] = match;
      tokens.push({
        type: operator ? 'operator' : (identifier ? 'identifier' : 'number'),
        value: operator ?? identifier ?? number,
      });
      cursor = TOKEN_PATTERN.lastIndex;
    }
    return { tokens, error: null };
  }

  function parseConditionExpression(expression) {
    const tokenized = tokenize(expression);
    if (tokenized.error) return { tree: null, error: tokenized.error };
    const tokens = tokenized.tokens;
    if (!tokens.length) return { tree: null, error: '请输入条件表达式' };
    let index = 0;
    const peek = () => tokens[index] ?? null;
    const consume = (value) => {
      if (peek()?.value !== value) return false;
      index += 1;
      return true;
    };
    const parsePrimary = () => {
      if (consume('(')) {
        const node = parseOr();
        if (!node) return null;
        if (!consume(')')) throw new Error('缺少右括号 )');
        return node;
      }
      const token = peek();
      if (!token || !['identifier', 'number'].includes(token.type)) throw new Error('此处需要变量、数值或括号');
      index += 1;
      if (token.type === 'identifier' && (token.value === 'true' || token.value === 'false')) {
        return { type: 'literal', value: token.value };
      }
      return { type: token.type === 'identifier' ? 'reference' : 'literal', value: token.value };
    };
    const parseComparison = () => {
      const left = parseAdditive();
      const operator = peek()?.value;
      if (!['==', '!=', '>=', '<=', '>', '<'].includes(operator)) return left;
      index += 1;
      return { type: 'binary', operator, left, right: parseAdditive() };
    };
    const parseAdditive = () => {
      let node = parseMultiplicative();
      while (['+', '-'].includes(peek()?.value)) {
        const operator = peek().value;
        index += 1;
        node = { type: 'binary', operator, left: node, right: parseMultiplicative() };
      }
      return node;
    };
    const parseMultiplicative = () => {
      let node = parseUnary();
      while (['*', '/'].includes(peek()?.value)) {
        const operator = peek().value;
        index += 1;
        node = { type: 'binary', operator, left: node, right: parseUnary() };
      }
      return node;
    };
    const parseAnd = () => {
      let node = parseComparison();
      while (consume('&&')) node = { type: 'binary', operator: '&&', left: node, right: parseComparison() };
      return node;
    };
    const parseOr = () => {
      let node = parseAnd();
      while (consume('||')) node = { type: 'binary', operator: '||', left: node, right: parseAnd() };
      return node;
    };
    function parseUnary() {
      if (consume('!')) return { type: 'unary', operator: '!', value: parseUnary() };
      if (consume('+')) return { type: 'unary', operator: '+', value: parseUnary() };
      if (consume('-')) return { type: 'unary', operator: '-', value: parseUnary() };
      return parsePrimary();
    }
    try {
      const tree = parseOr();
      if (index < tokens.length) return { tree: null, error: `无法连接符号 ${tokens[index].value}` };
      return { tree, error: null };
    } catch (error) {
      return { tree: null, error: error.message };
    }
  }

  */

  // [DIY兼容-条件解析入口] 保留原公开函数名，但统一转交独立校验器并返回完整类型信息。
  function parseConditionExpression(expression, variableGroups = []) {
    return window.PvzBetaDIYMaker.validateConditionExpression(expression, variableGroups);
  }

  function createConditionEditorController({ elements, getVariableGroups, onCreateVariable }) {
    let apply = null;
    let autocompleteItems = [];
    let autocompleteIndex = 0;
    const collapsedVariableScopes = new Set();

    // [DIY新增-条件实时校验] 每次输入、插入变量或变量库变更后调用独立编译校验器，并同步状态与应用按钮。
    function validateCurrentExpression() {
      const result = window.PvzBetaDIYMaker.validateConditionExpression(
        elements.conditionExpression.value,
        getVariableGroups(),
      );
      const status = elements.conditionExpressionStatus;
      elements.saveConditionEditor.disabled = !result.valid;
      elements.conditionExpression.setAttribute('aria-invalid', String(!result.valid));
      // 历史恢复会在条件弹窗关闭时刷新变量引用；缺少提示节点不能阻断游标提交。
      if (!status) return result;
      status.classList.toggle('is-valid', result.valid);
      status.classList.toggle('is-error', !result.valid);
      if (result.valid) {
        status.textContent = '条件语法正确';
        status.dataset.valueType = result.type;
        status.title = `推导类型：${result.type}`;
      } else {
        const position = Number.isInteger(result.errorOffset)
          ? `第 ${result.errorOffset + 1} 个字符：`
          : '';
        status.textContent = `${position}${result.message}`;
        status.dataset.valueType = '';
        status.title = result.message;
      }
      return result;
    }

    function renderVariableReferences() {
      elements.conditionVariableList.replaceChildren();
      getVariableGroups().forEach((group) => {
        const expanded = !collapsedVariableScopes.has(group.scope);
        const section = document.createElement('section');
        section.className = 'condition-variable-tree-group';
        const parent = document.createElement('div');
        parent.className = 'condition-variable-tree-parent';
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'condition-variable-tree-toggle';
        toggle.dataset.conditionScopeToggle = group.scope;
        toggle.setAttribute('aria-expanded', String(expanded));
        toggle.setAttribute('aria-label', `${expanded ? '收起' : '展开'} ${group.scope}`);
        toggle.textContent = expanded ? '⌄' : '›';
        const icon = document.createElement('span');
        icon.className = `asset-thumb variable-scope-icon is-${group.scope.toLowerCase()}`;
        icon.textContent = group.scope[0];
        const detail = document.createElement('span');
        const title = document.createElement('b');
        title.textContent = group.scope;
        const count = document.createElement('small');
        count.textContent = `${group.entries.length} 个变量`;
        detail.append(title, count);
        const add = document.createElement('button');
        add.type = 'button';
        add.className = 'variable-tree-add condition-variable-add';
        add.dataset.createConditionVariable = group.scope;
        add.setAttribute('aria-label', `新增 ${group.scope} 变量`);
        add.title = `新增 ${group.scope} 变量`;
        parent.append(toggle, icon, detail, add);
        section.append(parent);
        const children = document.createElement('div');
        children.className = 'condition-variable-tree-children';
        children.hidden = !expanded;
        if (!group.entries.length) {
          const empty = document.createElement('small');
          empty.className = 'variable-tree-empty';
          empty.textContent = '暂无变量';
          children.append(empty);
        }
        group.entries.forEach((entry) => {
          const reference = `${group.scope}.${entry.name}`;
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'condition-variable-tree-entry';
          // [DIY新增-条件变量类型过滤] string/const 保留显示与类型提示，但不可插入条件表达式。
          button.disabled = ['string', 'const'].includes(entry.type);
          button.title = button.disabled ? `${reference} 为 ${entry.type} 类型，不能用于条件表达式` : reference;
          button.dataset.conditionReference = reference;
          const branch = document.createElement('span');
          branch.className = 'variable-tree-branch';
          branch.textContent = '└';
          const name = document.createElement('b');
          name.textContent = entry.name;
          const type = document.createElement('span');
          type.className = 'variable-tree-type';
          type.textContent = entry.type;
          const referenceLabel = document.createElement('small');
          referenceLabel.textContent = reference;
          button.append(branch, name, type, referenceLabel);
          children.append(button);
        });
        section.append(children);
        elements.conditionVariableList.append(section);
      });
      validateCurrentExpression();
    }

    function insertReference(reference) {
      const input = elements.conditionExpression;
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? start;
      input.value = `${input.value.slice(0, start)}${reference}${input.value.slice(end)}`;
      const cursor = start + reference.length;
      input.focus();
      input.setSelectionRange(cursor, cursor);
      renderAutocomplete();
      validateCurrentExpression();
    }

    function getAutocompletePrefix() {
      const input = elements.conditionExpression;
      const cursor = input.selectionStart ?? input.value.length;
      const beforeCursor = input.value.slice(0, cursor);
      return beforeCursor.match(/[A-Za-z_][\w.]*$/)?.[0] ?? '';
    }

    function applyAutocomplete(reference) {
      const input = elements.conditionExpression;
      const cursor = input.selectionStart ?? input.value.length;
      const prefix = getAutocompletePrefix();
      const start = cursor - prefix.length;
      input.value = `${input.value.slice(0, start)}${reference}${input.value.slice(cursor)}`;
      const nextCursor = start + reference.length;
      input.focus();
      input.setSelectionRange(nextCursor, nextCursor);
      elements.conditionAutocomplete.hidden = true;
      validateCurrentExpression();
    }

    function renderAutocomplete() {
      const prefix = getAutocompletePrefix();
      const normalizedPrefix = prefix.toLowerCase();
      autocompleteItems = prefix
        ? getVariableGroups().flatMap((group) => group.entries.map((entry) => ({
          reference: `${group.scope}.${entry.name}`,
          type: entry.type,
        }))).filter((item) => ['int', 'float', 'bool'].includes(item.type)
          && item.reference.toLowerCase().startsWith(normalizedPrefix)).slice(0, 8)
        : [];
      autocompleteIndex = Math.min(autocompleteIndex, Math.max(0, autocompleteItems.length - 1));
      elements.conditionAutocomplete.replaceChildren();
      if (!autocompleteItems.length) {
        elements.conditionAutocomplete.hidden = true;
        return;
      }
      autocompleteItems.forEach((item, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'condition-autocomplete-item';
        button.classList.toggle('is-active', index === autocompleteIndex);
        button.dataset.conditionAutocomplete = item.reference;
        const name = document.createElement('b');
        name.textContent = item.reference;
        const type = document.createElement('small');
        type.textContent = item.type;
        button.append(name, type);
        elements.conditionAutocomplete.append(button);
      });
      elements.conditionAutocomplete.hidden = false;
    }

    function open({ expression, onApply }) {
      apply = onApply;
      collapsedVariableScopes.clear();
      elements.conditionExpression.value = String(expression ?? '');
      renderVariableReferences();
      renderAutocomplete();
      validateCurrentExpression();
      if (!elements.conditionEditorDialog.open) elements.conditionEditorDialog.showModal();
      elements.conditionExpression.focus();
    }

    function attachEvents() {
      elements.conditionExpression.addEventListener('input', () => {
        autocompleteIndex = 0;
        renderAutocomplete();
        validateCurrentExpression();
      });
      elements.conditionExpression.addEventListener('keydown', (event) => {
        if (elements.conditionAutocomplete.hidden) return;
        if (event.key === 'ArrowDown') {
          autocompleteIndex = Math.min(autocompleteItems.length - 1, autocompleteIndex + 1);
          renderAutocomplete();
          event.preventDefault();
        } else if (event.key === 'ArrowUp') {
          autocompleteIndex = Math.max(0, autocompleteIndex - 1);
          renderAutocomplete();
          event.preventDefault();
        } else if ((event.key === 'Tab' || event.key === 'Enter') && autocompleteItems[autocompleteIndex]) {
          applyAutocomplete(autocompleteItems[autocompleteIndex].reference);
          event.preventDefault();
        } else if (event.key === 'Escape') {
          elements.conditionAutocomplete.hidden = true;
        }
      });
      elements.conditionAutocomplete.addEventListener('click', (event) => {
        const item = event.target.closest('[data-condition-autocomplete]');
        if (item) applyAutocomplete(item.dataset.conditionAutocomplete);
      });
      elements.conditionVariableList.addEventListener('click', (event) => {
        const toggle = event.target.closest('[data-condition-scope-toggle]');
        if (toggle) {
          const { conditionScopeToggle: scope } = toggle.dataset;
          if (collapsedVariableScopes.has(scope)) collapsedVariableScopes.delete(scope);
          else collapsedVariableScopes.add(scope);
          renderVariableReferences();
          return;
        }
        const create = event.target.closest('[data-create-condition-variable]');
        if (create) {
          onCreateVariable?.(create.dataset.createConditionVariable);
          return;
        }
        const button = event.target.closest('[data-condition-reference]');
        if (button) insertReference(button.dataset.conditionReference);
      });
      elements.conditionOperatorList.addEventListener('click', (event) => {
        const button = event.target.closest('[data-condition-token]');
        if (button) insertReference(button.dataset.conditionToken);
      });
      elements.saveConditionEditor.addEventListener('click', () => {
        // [DIY新增-非法条件保存拦截] 保存前再次校验；无效表达式不触发 onApply，也不关闭编辑器。
        const validation = validateCurrentExpression();
        if (!validation.valid) return;
        apply?.(elements.conditionExpression.value.trim());
        elements.conditionEditorDialog.close();
      });
    }

    return Object.freeze({ open, attachEvents, renderVariableReferences, renderAutocomplete, validateCurrentExpression });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, {
    parseConditionExpression,
    createConditionEditorController,
  });
})();
