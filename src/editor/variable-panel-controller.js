(() => {
  // 变量树、弹窗及其输入控件独立管理；不改变变量库或 JSON 的既有语义。
  function createVariablePanelController({
    elements,
    variableLibrary,
    matchesSearch,
    clearSearch,
    showControls,
    setResourceBindingVisibility,
    captureHistory,
    onMutation,
    beforeDeleteVariable,
    popupPanelController,
  }) {
    let activePanel = 'controls';
    let activeVariableScope = null;
    let editingVariableId = null;
    let onEditorSaved = null;
    let batchCreateMode = false;
    let draggingConfigVariableId = null;

    function syncTabs() {
      document.querySelectorAll('[data-left-panel-tab]').forEach((tab) => {
        tab.classList.toggle('is-active', tab.dataset.leftPanelTab === activePanel);
      });
      const isLevelsPanel = activePanel === 'levels';
      const isPopupsPanel = activePanel === 'popups';
      const isDedicatedPanel = isLevelsPanel || isPopupsPanel;
      // [DIY新增-左侧专用页签] 关卡与弹窗各自拥有完整列表，切换时必须隐藏资源搜索和目录，避免内容叠在一起。
      elements.assetSearchBox.hidden = isDedicatedPanel;
      elements.assetSectionTitle.hidden = isDedicatedPanel;
      elements.assetList.hidden = isDedicatedPanel;
      elements.levelPanel.hidden = !isLevelsPanel;
      elements.popupPanel.hidden = !isPopupsPanel;
      const searchPlaceholders = {
        controls: '筛选控件',
        variables: '筛选变量',
        levels: '筛选关卡',
        popups: '筛选弹窗',
      };
      elements.assetSearch.placeholder = searchPlaceholders[activePanel] ?? searchPlaceholders.controls;
    }

    // [DIY修复-历史恢复左栏状态] 历史快照只描述工程数据，不能借恢复流程改写用户正在浏览的左侧页签。
    function getViewState() {
      return Object.freeze({ activePanel });
    }

    // [DIY修复-历史恢复左栏状态] 恢复可见性和页签高亮时不调用各页签的打开函数，
    // 避免清空搜索、跳回资源根目录或把变量页误切回“控件”。
    function restoreViewState(state) {
      const panel = state?.activePanel;
      if (!['controls', 'variables', 'levels', 'popups'].includes(panel)) return false;
      activePanel = panel;
      syncTabs();
      if (activePanel === 'variables') renderVariableScopes();
      else if (activePanel === 'popups') popupPanelController?.refresh?.();
      return true;
    }

    function renderTitle() {
      elements.assetSectionTitle.replaceChildren();
      const path = document.createElement('span');
      path.className = 'resource-path';
      const current = document.createElement('strong');
      current.textContent = '变量';
      path.append(current);
      elements.assetSectionTitle.append(path);
    }

    function showControlsPanel() {
      activePanel = 'controls';
      activeVariableScope = null;
      clearSearch();
      syncTabs();
      showControls();
    }

    function showVariablesPanel() {
      activePanel = 'variables';
      activeVariableScope = null;
      clearSearch();
      syncTabs();
      renderVariableScopes();
    }

    function showLevelsPanel() {
      activePanel = 'levels';
      activeVariableScope = null;
      clearSearch();
      setResourceBindingVisibility(false);
      syncTabs();
    }

    function showPopupsPanel() {
      activePanel = 'popups';
      activeVariableScope = null;
      clearSearch();
      setResourceBindingVisibility(false);
      syncTabs();
      popupPanelController?.refresh?.();
    }

    function renderVariableScopes() {
      activeVariableScope = null;
      setResourceBindingVisibility(false);
      elements.assetList.classList.remove('icon-view', 'is-external-drop-target');
      renderTitle();
      elements.assetList.replaceChildren();
      const scopes = variableLibrary.scopes.filter((scope) => {
        const entries = variableLibrary.list(scope);
        return matchesSearch(scope, `${scope} 变量`)
          || entries.some((entry) => matchesSearch(entry.name, entry.value, scope));
      });
      scopes.forEach((scope) => {
        const allEntries = variableLibrary.list(scope);
        const entries = allEntries.filter((entry) => matchesSearch(entry.name, entry.value, scope));
        const group = document.createElement('section');
        group.className = 'variable-tree-group';
        const parent = document.createElement('div');
        parent.className = 'variable-tree-parent';
        const chevron = document.createElement('span');
        chevron.className = 'variable-tree-chevron';
        chevron.textContent = '▾';
        const icon = document.createElement('span');
        icon.className = `asset-thumb variable-scope-icon is-${scope.toLowerCase()}`;
        icon.textContent = scope.slice(0, 1);
        const detail = document.createElement('span');
        const title = document.createElement('b');
        title.textContent = scope;
        const count = document.createElement('small');
        count.textContent = `${variableLibrary.list(scope).length} 个变量`;
        detail.append(title, count);
        const add = document.createElement('button');
        add.type = 'button';
        add.className = 'variable-tree-add';
        add.dataset.addVariable = scope;
        add.title = `新增 ${scope} 变量`;
        add.textContent = '＋';
        parent.append(chevron, icon, detail, add);
        const children = document.createElement('div');
        children.className = 'variable-tree-children';
        entries.forEach((entry) => {
          const item = document.createElement('div');
          item.className = `variable-tree-entry${scope === 'Config' ? ' has-order' : ''}`;
          if (scope === 'Config') {
            // [DIY配置拖拽排序] Config 是唯一具有显示顺序语义的变量分区。
            item.draggable = true;
            item.dataset.configDragVariable = entry.id;
            item.title = '可拖动调整注册顺序';
          }
          const branch = document.createElement('span');
          branch.className = 'variable-tree-branch';
          branch.textContent = '└';
          const name = document.createElement('b');
          name.textContent = entry.name;
          const type = document.createElement('span');
          type.className = 'variable-tree-type';
          type.textContent = entry.type;
          const value = document.createElement('small');
          value.textContent = entry.value || '空值';
          // [DIY配置注册顺序] 仅 Config 显示排序按钮；导出 JSON 与 ExtraDIYList 配置页均保持此顺序。
          let order = null;
          if (scope === 'Config') {
            const currentIndex = allEntries.findIndex((candidate) => candidate.id === entry.id);
            order = document.createElement('span');
            order.className = 'variable-tree-order';
            const up = document.createElement('button');
            up.type = 'button';
            up.dataset.moveConfigVariable = entry.id;
            up.dataset.moveConfigVariableDelta = '-1';
            up.title = '上移注册顺序';
            up.setAttribute('aria-label', `上移 Config 变量：${entry.name}`);
            up.textContent = '↑';
            up.disabled = currentIndex <= 0;
            const top = document.createElement('button');
            top.type = 'button';
            top.dataset.pinConfigVariable = entry.id;
            top.dataset.pinConfigVariablePosition = 'top';
            top.title = '置顶';
            top.setAttribute('aria-label', `置顶 Config 变量：${entry.name}`);
            top.textContent = '⇈';
            top.disabled = currentIndex <= 0;
            const down = document.createElement('button');
            down.type = 'button';
            down.dataset.moveConfigVariable = entry.id;
            down.dataset.moveConfigVariableDelta = '1';
            down.title = '下移注册顺序';
            down.setAttribute('aria-label', `下移 Config 变量：${entry.name}`);
            down.textContent = '↓';
            down.disabled = currentIndex < 0 || currentIndex >= allEntries.length - 1;
            const bottom = document.createElement('button');
            bottom.type = 'button';
            bottom.dataset.pinConfigVariable = entry.id;
            bottom.dataset.pinConfigVariablePosition = 'bottom';
            bottom.title = '置底';
            bottom.setAttribute('aria-label', `置底 Config 变量：${entry.name}`);
            bottom.textContent = '⇊';
            bottom.disabled = currentIndex < 0 || currentIndex >= allEntries.length - 1;
            order.append(top, up, down, bottom);
          }
          const edit = document.createElement('button');
          edit.type = 'button';
          edit.className = 'variable-tree-action';
          edit.dataset.editVariable = entry.id;
          edit.dataset.editVariableScope = scope;
          edit.textContent = '编辑';
          const remove = document.createElement('button');
          remove.type = 'button';
          remove.className = 'variable-tree-action is-delete';
          remove.dataset.deleteVariable = entry.id;
          remove.dataset.deleteVariableScope = scope;
          remove.textContent = '删除';
          item.append(branch, name, type, value);
          if (order) item.append(order);
          item.append(edit, remove);
          children.append(item);
        });
        if (!entries.length) {
          const empty = document.createElement('p');
          empty.className = 'variable-tree-empty';
          empty.textContent = '暂无变量';
          children.append(empty);
        }
        group.append(parent, children);
        elements.assetList.append(group);
      });
      if (!scopes.length) elements.assetList.innerHTML = '<p class="button-resource-empty">没有匹配的变量</p>';
    }

    function syncEditorTypeHint() {
      const type = elements.variableEditorType.value;
      const usesFixedRuntimeInput = (activeVariableScope === 'Save' || activeVariableScope === 'Config')
        && (type === 'int' || type === 'bool' || type === 'float');
      const isBooleanRuntimeValue = usesFixedRuntimeInput && type === 'bool';
      const isNumberRuntimeValue = usesFixedRuntimeInput && (type === 'int' || type === 'float');
      const hints = {
        int: '整数，例如：0',
        bool: '布尔值',
        float: '小数，例如：1.0',
        string: '文本内容，例如：关卡标题',
        const: '常量文本，例如：固定提示语',
      };
      elements.variableEditorNumber.hidden = !isNumberRuntimeValue;
      elements.variableEditorBoolField.hidden = !isBooleanRuntimeValue;
      elements.variableEditorValue.hidden = usesFixedRuntimeInput;
      if (isNumberRuntimeValue) {
        elements.variableEditorNumber.step = type === 'int' ? '1' : 'any';
        elements.variableEditorNumber.dataset.variableNumberKind = type;
        elements.variableEditorNumber.min = type === 'int' ? '-2147483648' : '-3.402823466e38';
        elements.variableEditorNumber.max = type === 'int' ? '2147483647' : '3.402823466e38';
        if (!elements.variableEditorNumber.value) elements.variableEditorNumber.value = '0';
      }
      if (isBooleanRuntimeValue) {
        elements.variableEditorBoolText.textContent = elements.variableEditorBoolean.checked ? 'true' : 'false';
      }
      elements.variableEditorValue.placeholder = hints[type] ?? '按所选类型填写变量值';
      syncConfigColorControls();
    }

    // [DIY配置颜色] 色板只服务 Config；未勾选不保存颜色字段，避免旧项目被无意补上默认色。
    function syncConfigColorControls() {
      const isConfig = activeVariableScope === 'Config';
      elements.variableEditorConfigColors.hidden = !isConfig;
      elements.variableEditorTextColor.disabled = !isConfig || !elements.variableEditorUseTextColor.checked;
      elements.variableEditorButtonColor.disabled = !isConfig || !elements.variableEditorUseButtonColor.checked;
    }

    function colorInputValue(value, fallback) {
      const match = /^0x([0-9a-f]{6})[0-9a-f]{2}$/iu.exec(String(value ?? '').trim());
      return match ? `#${match[1].toLowerCase()}` : fallback;
    }

    function writeEditorConfigColors(entry) {
      const isConfig = activeVariableScope === 'Config';
      elements.variableEditorUseTextColor.checked = isConfig && Boolean(entry?.textColor);
      elements.variableEditorUseButtonColor.checked = isConfig && Boolean(entry?.buttonColor);
      elements.variableEditorTextColor.value = colorInputValue(entry?.textColor, '#ffffff');
      elements.variableEditorButtonColor.value = colorInputValue(entry?.buttonColor, '#3a3a40');
      syncConfigColorControls();
    }

    function readEditorConfigColors() {
      if (activeVariableScope !== 'Config') return { textColor: null, buttonColor: null };
      const toRgba = (color) => `0x${String(color ?? '').replace(/^#/, '').toUpperCase()}FF`;
      return {
        textColor: elements.variableEditorUseTextColor.checked ? toRgba(elements.variableEditorTextColor.value) : null,
        buttonColor: elements.variableEditorUseButtonColor.checked ? toRgba(elements.variableEditorButtonColor.value) : null,
      };
    }

    function readEditorValue() {
      const usesFixedRuntimeInput = (activeVariableScope === 'Save' || activeVariableScope === 'Config')
        && ['int', 'bool', 'float'].includes(elements.variableEditorType.value);
      if (!usesFixedRuntimeInput) return elements.variableEditorValue.value;
      if (elements.variableEditorType.value === 'bool') return elements.variableEditorBoolean.checked ? 'true' : 'false';
      return elements.variableEditorNumber.value;
    }

    function writeEditorValue(value) {
      const text = String(value ?? '');
      const usesFixedRuntimeInput = (activeVariableScope === 'Save' || activeVariableScope === 'Config')
        && ['int', 'bool', 'float'].includes(elements.variableEditorType.value);
      if (!usesFixedRuntimeInput) {
        elements.variableEditorValue.value = text;
        return;
      }
      if (elements.variableEditorType.value === 'bool') {
        elements.variableEditorBoolean.checked = text === 'true';
        elements.variableEditorBoolText.textContent = elements.variableEditorBoolean.checked ? 'true' : 'false';
        return;
      }
      elements.variableEditorNumber.value = text || '0';
    }

    function handleEditorTypeChange() {
      if (activeVariableScope === 'Save' || activeVariableScope === 'Config') {
        if (elements.variableEditorType.value === 'bool') elements.variableEditorBoolean.checked = false;
        else elements.variableEditorNumber.value = '0';
      }
      syncEditorTypeHint();
    }

    function syncEditorMode() {
      const isEditing = Boolean(editingVariableId);
      const batchActive = batchCreateMode && !isEditing;
      elements.toggleVariableEditorBatch.hidden = isEditing;
      elements.variableEditorBatchField.hidden = !batchActive;
      elements.toggleVariableEditorBatch.textContent = batchActive ? '单个新增' : '批量新增';
      elements.variableEditorTitle.textContent = isEditing
        ? `编辑 ${activeVariableScope} 变量`
        : (batchActive ? `批量新增 ${activeVariableScope} 变量` : `新增 ${activeVariableScope} 变量`);
      elements.saveVariableEditor.textContent = batchActive ? '批量保存' : '保存变量';
      elements.variableEditorName.placeholder = batchActive
        ? '例如：reward_%d（未填写 %d 会自动补全）'
        : '例如：selectedCard';
    }

    function toggleBatchCreateMode() {
      if (editingVariableId) return;
      batchCreateMode = !batchCreateMode;
      syncEditorMode();
      elements.variableEditorMessage.textContent = '';
      elements.variableEditorName.focus();
    }

    function openEditor(scope, variableId = null, { onSaved = null } = {}) {
      const entry = variableId ? variableLibrary.get(scope, variableId) : null;
      if (!variableLibrary.scopes.includes(scope) || (variableId && !entry)) return;
      activeVariableScope = scope;
      editingVariableId = entry?.id ?? null;
      batchCreateMode = false;
      onEditorSaved = onSaved;
      elements.variableEditorScope.textContent = scope;
      elements.variableEditorName.value = entry?.name ?? '';
      elements.variableEditorBatchCount.value = '2';
      elements.variableEditorType.replaceChildren();
      variableLibrary.typesForScope(scope).forEach((type) => {
        const option = document.createElement('option');
        option.value = type;
        option.textContent = type;
        elements.variableEditorType.append(option);
      });
      elements.variableEditorType.value = entry?.type ?? variableLibrary.typesForScope(scope)[0];
      syncEditorTypeHint();
      writeEditorValue(entry?.value ?? '');
      writeEditorConfigColors(entry);
      syncEditorMode();
      elements.variableEditorMessage.textContent = '';
      if (!elements.variableEditorDialog.open) elements.variableEditorDialog.showModal();
      elements.variableEditorName.focus();
    }

    function saveEditor() {
      if (!activeVariableScope) return;
      const historyBefore = captureHistory?.();
      const didBatchCreate = batchCreateMode && !editingVariableId;
      const wasEditing = Boolean(editingVariableId);
      const configColors = readEditorConfigColors();
      const result = didBatchCreate
        ? variableLibrary.saveBatch(activeVariableScope, {
          name: elements.variableEditorName.value,
          type: elements.variableEditorType.value,
          value: readEditorValue(),
          count: elements.variableEditorBatchCount.value,
          ...configColors,
        })
        : variableLibrary.save(activeVariableScope, {
          id: editingVariableId,
          name: elements.variableEditorName.value,
          type: elements.variableEditorType.value,
          value: readEditorValue(),
          ...configColors,
        });
      const savedEntries = result.entries ?? (result.entry ? [result.entry] : []);
      if (!savedEntries.length) {
        elements.variableEditorMessage.textContent = result.error === 'duplicate-name'
          ? '名称与已有变量或本批次其他变量重复，未创建任何变量。'
          : (result.error === 'reserved-search-character'
            ? '名称不能包含双引号；双引号保留给精确搜索。'
          : (result.error === 'unsupported-type'
            ? '该分区不支持所选变量类型。'
              : (result.error === 'invalid-color'
                ? '颜色格式无效。'
            : (result.error === 'invalid-value'
              ? '该类型只能填写固定值。'
              : (result.error === 'invalid-count' ? '新增数量需为 1 到 1000 的整数。' : '请输入变量名。')))));
        return;
      }
      const savedCallback = onEditorSaved;
      onEditorSaved = null;
      const historyLabel = didBatchCreate
        ? `批量新增变量 ${activeVariableScope} ${savedEntries.length} 个`
        : `${wasEditing ? '修改' : '新增'}变量 ${activeVariableScope}.${savedEntries[0].name}`;
      onMutation?.(historyBefore, { historyLabel });
      // 从按钮动作窗口打开变量编辑器时，不能把外部左栏强制切换成变量树；仅当前本来就在变量页才重绘。
      if (activePanel === 'variables') renderVariableScopes();
      elements.variableEditorDialog.close();
      // 先通知历史，再回填动作草稿：动作窗口关闭时可得到“新增变量 → 修改按钮动作”的正确时间线。
      savedCallback?.(didBatchCreate ? savedEntries : savedEntries[0]);
    }

    function handleClick(event) {
      const leftPanelTab = event.target.closest('[data-left-panel-tab]');
      if (leftPanelTab) {
        if (leftPanelTab.dataset.leftPanelTab === 'variables') showVariablesPanel();
        else if (leftPanelTab.dataset.leftPanelTab === 'levels') showLevelsPanel();
        else if (leftPanelTab.dataset.leftPanelTab === 'popups') showPopupsPanel();
        else showControlsPanel();
      }
      const addVariable = event.target.closest('[data-add-variable]');
      if (addVariable) openEditor(addVariable.dataset.addVariable);
      const editVariable = event.target.closest('[data-edit-variable]');
      if (editVariable) openEditor(editVariable.dataset.editVariableScope, editVariable.dataset.editVariable);
      const deleteVariable = event.target.closest('[data-delete-variable]');
      if (deleteVariable) deleteVariableEntry(deleteVariable.dataset.deleteVariableScope, deleteVariable.dataset.deleteVariable);
      const moveConfigVariable = event.target.closest('[data-move-config-variable]');
      if (moveConfigVariable) moveConfigVariableEntry(moveConfigVariable.dataset.moveConfigVariable, moveConfigVariable.dataset.moveConfigVariableDelta);
      const pinConfigVariable = event.target.closest('[data-pin-config-variable]');
      if (pinConfigVariable) moveConfigVariableTo(pinConfigVariable.dataset.pinConfigVariable,
        pinConfigVariable.dataset.pinConfigVariablePosition === 'top' ? 0 : variableLibrary.list('Config').length - 1);
      if (event.target.closest('[data-close-variable-editor]')) elements.variableEditorDialog.close();
    }

    function deleteVariableEntry(scope, variableId) {
      const historyBefore = captureHistory?.();
      const entry = variableLibrary.get(scope, variableId);
      if (!entry || beforeDeleteVariable?.(scope, entry) === false) return false;
      if (!variableLibrary.remove(scope, variableId)) return false;
      renderVariableScopes();
      onMutation?.(historyBefore, { historyLabel: `删除变量 ${scope}.${entry.name || '未命名'}` });
      return true;
    }

    function moveConfigVariableEntry(variableId, delta) {
      const entry = variableLibrary.get('Config', variableId);
      const historyBefore = captureHistory?.();
      if (!entry || !variableLibrary.move('Config', variableId, Number(delta))) return false;
      renderVariableScopes();
      onMutation?.(historyBefore, { historyLabel: `调整变量顺序 Config.${entry.name}` });
      return true;
    }

    function moveConfigVariableTo(variableId, targetIndex) {
      const entry = variableLibrary.get('Config', variableId);
      const historyBefore = captureHistory?.();
      if (!entry || !variableLibrary.moveTo('Config', variableId, Number(targetIndex))) return false;
      renderVariableScopes();
      onMutation?.(historyBefore, { historyLabel: `调整变量顺序 Config.${entry.name}` });
      return true;
    }

    function clearConfigDragState() {
      draggingConfigVariableId = null;
      elements.assetList.querySelectorAll('.is-config-dragging,.is-config-drop-target').forEach((item) => {
        item.classList.remove('is-config-dragging', 'is-config-drop-target');
      });
    }

    function handleConfigDragStart(event) {
      const item = event.target.closest('[data-config-drag-variable]');
      if (!item) return;
      draggingConfigVariableId = item.dataset.configDragVariable;
      item.classList.add('is-config-dragging');
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', draggingConfigVariableId);
    }

    function handleConfigDragOver(event) {
      const item = event.target.closest('[data-config-drag-variable]');
      if (!item || !draggingConfigVariableId || item.dataset.configDragVariable === draggingConfigVariableId) return;
      event.preventDefault();
      elements.assetList.querySelectorAll('.is-config-drop-target').forEach((entry) => entry.classList.remove('is-config-drop-target'));
      item.classList.add('is-config-drop-target');
      event.dataTransfer.dropEffect = 'move';
    }

    function handleConfigDrop(event) {
      const target = event.target.closest('[data-config-drag-variable]');
      const sourceId = draggingConfigVariableId;
      if (!target || !sourceId || target.dataset.configDragVariable === sourceId) {
        clearConfigDragState();
        return;
      }
      event.preventDefault();
      const entries = variableLibrary.list('Config');
      const sourceIndex = entries.findIndex((entry) => entry.id === sourceId);
      let targetIndex = entries.findIndex((entry) => entry.id === target.dataset.configDragVariable);
      if (sourceIndex < 0 || targetIndex < 0) {
        clearConfigDragState();
        return;
      }
      if (event.clientY > target.getBoundingClientRect().top + target.getBoundingClientRect().height / 2) targetIndex += 1;
      if (sourceIndex < targetIndex) targetIndex -= 1;
      clearConfigDragState();
      moveConfigVariableTo(sourceId, targetIndex);
    }

    function handleSearch() {
      if (activePanel === 'levels' || activePanel === 'popups') return true;
      if (activePanel !== 'variables') return false;
      renderVariableScopes();
      return true;
    }

    function attachEvents() {
      elements.saveVariableEditor.addEventListener('click', saveEditor);
      elements.toggleVariableEditorBatch.addEventListener('click', toggleBatchCreateMode);
      elements.variableEditorType.addEventListener('change', handleEditorTypeChange);
      elements.variableEditorBoolean.addEventListener('change', syncEditorTypeHint);
      [elements.variableEditorUseTextColor, elements.variableEditorUseButtonColor].forEach((input) => input.addEventListener('change', syncConfigColorControls));
      elements.assetList.addEventListener('dragstart', handleConfigDragStart);
      elements.assetList.addEventListener('dragover', handleConfigDragOver);
      elements.assetList.addEventListener('drop', handleConfigDrop);
      elements.assetList.addEventListener('dragend', clearConfigDragState);
      elements.variableEditorDialog.addEventListener('close', () => {
        editingVariableId = null;
        onEditorSaved = null;
        batchCreateMode = false;
      });
    }

    // [DIY新增-工程历史变量面板刷新] 撤回/重做后只重绘当前变量视图，不改变左侧当前页签。
    function refresh() {
      if (activePanel === 'variables') {
        renderVariableScopes();
        return true;
      }
      if (activePanel === 'popups') {
        popupPanelController?.refresh?.();
        return true;
      }
      return false;
    }

    return Object.freeze({
      syncTabs,
      getViewState,
      restoreViewState,
      refresh,
      showControlsPanel,
      showLevelsPanel,
      openEditor,
      deleteVariableEntry,
      moveConfigVariableEntry,
      handleClick,
      handleSearch,
      attachEvents,
    });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createVariablePanelController });
})();
