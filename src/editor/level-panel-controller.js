(() => {
  // [DIY预留-关卡文件摘要] 当前只保留选中文件的名称；未确认格式前不解析关卡内容、不写入工程 JSON。
  function summarizeLevelFile(files) {
    const file = Array.from(files ?? []).find((entry) => entry && typeof entry.name === 'string');
    const fileName = String(file?.name ?? '').trim();
    const name = fileName.replace(/\.[^.]+$/, '').trim();
    return Object.freeze({
      isValid: Boolean(name),
      name,
      fileName,
    });
  }

  // [DIY预留-浏览器关卡读取拦截] accept 属性不是安全校验：拖入文件可绕过它，必须同时检查扩展名与已确认的 βdiy 字节规则。
  function isSupportedLevelFileName(fileName) {
    return /\.(?:βdiy|diy)$/iu.test(String(fileName ?? '').trim());
  }

  async function validateLevelFile(files, validateBetaDiyFile) {
    const file = Array.from(files ?? []).find((entry) => entry && typeof entry.name === 'string');
    const summary = summarizeLevelFile(file ? [file] : []);
    if (!summary.isValid) return Object.freeze({ ...summary, message: '请选择可读取的关卡文件' });
    if (!isSupportedLevelFileName(summary.fileName)) {
      return Object.freeze({ ...summary, isValid: false, message: '仅支持βdiy文件' });
    }
    if (typeof validateBetaDiyFile !== 'function') {
      return Object.freeze({ ...summary, isValid: false, message: 'βdiy 文件校验器未就绪' });
    }
    const validation = await validateBetaDiyFile(file);
    return Object.freeze({
      ...summary,
      isValid: Boolean(validation?.valid),
      message: validation?.message || '关卡文件校验失败',
    });
  }

  // [DIY预留-关卡历史快照] 关卡仍不进入 JSON/导出；仅在当前编辑会话中参与工程撤回与重做。
  function normalizeVictoryActions(actions) {
    return (Array.isArray(actions) ? actions : [])
      .filter((action) => action?.type === '设置变量' && String(action.id ?? '').trim())
      .map((action) => Object.freeze({
        id: String(action.id),
        type: '设置变量',
        variable: action.variable?.scope && action.variable?.id
          ? { scope: String(action.variable.scope), id: String(action.variable.id) } : null,
        value: String(action.value ?? ''),
      }));
  }

  function normalizeLevelSnapshot(snapshot) {
    const entries = Array.isArray(snapshot?.levels) ? snapshot.levels : [];
    return entries
      .filter((entry) => entry && String(entry.id ?? '').trim() && String(entry.name ?? '').trim())
      .map((entry) => Object.freeze({
        id: String(entry.id).trim(),
        name: String(entry.name).trim(),
        fileName: String(entry.fileName ?? '').trim(),
        victoryActions: normalizeVictoryActions(entry.victoryActions),
      }));
  }

  function getNextLevelId(levels) {
    const largestId = levels.reduce((largest, level) => {
      const match = /^level-(\d+)$/.exec(level.id);
      return match ? Math.max(largest, Number(match[1])) : largest;
    }, 0);
    return largestId + 1;
  }

  function createLevelPanelController({ elements, variableLibrary, captureHistory, onMutation, validateBetaDiyFile, beforeDeleteLevel }) {
    let levels = [];
    let pendingFile = null;
    let activePage = 'file';
    let nextId = 1;
    let pendingValidationId = 0;
    let editingLevelId = null;
    let pendingReplacement = null;
    let replacementValidationId = 0;
    let pendingVictoryActions = [];
    let editingVictoryActions = [];
    let editHistoryBefore = null;
    let nextVictoryActionId = 1;

    function createVictoryAction() {
      return { id: `level-victory-action:${nextVictoryActionId++}`, type: '设置变量', variable: null, value: '' };
    }

    function cloneVictoryActions(actions) {
      return normalizeVictoryActions(structuredClone(actions));
    }

    function getVictoryActionEntry(action) {
      return action?.variable?.scope && action?.variable?.id
        ? variableLibrary?.get(action.variable.scope, action.variable.id) : null;
    }

    function defaultVictoryActionValue(entry) {
      if (!entry || entry.type === 'bool') return 'false';
      if (entry.type === 'int' || entry.type === 'float') return '0';
      return '';
    }

    function normalizeVictoryActionValue(entry, value) {
      const text = String(value ?? '').trim();
      if (!entry) return '';
      if (entry.type === 'bool') return text === 'true' ? 'true' : 'false';
      if (entry.type === 'int') {
        const numeric = Number(text);
        return Number.isFinite(numeric) ? String(Math.max(-2147483648, Math.min(2147483647, Math.trunc(numeric)))) : '0';
      }
      if (entry.type === 'float') {
        const numeric = Number(text);
        return Number.isFinite(numeric) ? String(Math.max(-3.402823466e38, Math.min(3.402823466e38, numeric))) : '0';
      }
      return String(value ?? '');
    }

    function getVictoryActions(context) {
      return context === 'edit' ? editingVictoryActions : pendingVictoryActions;
    }

    function renderVictoryActions(context) {
      const target = context === 'edit' ? elements.levelEditVictoryActionList : elements.levelCreateVictoryActionList;
      if (!target) return;
      target.replaceChildren();
      const actions = getVictoryActions(context);
      actions.forEach((action, index) => {
        const row = document.createElement('article');
        row.className = 'level-victory-action-row';
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'level-victory-action-delete';
        remove.dataset.levelVictoryDelete = action.id;
        remove.dataset.levelVictoryContext = context;
        remove.textContent = '×';
        const badge = document.createElement('span');
        badge.textContent = String(index + 1);
        const label = document.createElement('b');
        label.textContent = '设置变量';
        const select = document.createElement('select');
        select.dataset.levelVictoryVariable = action.id;
        select.dataset.levelVictoryContext = context;
        const placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = '选择变量';
        select.append(placeholder);
        variableLibrary?.scopes.forEach((scope) => variableLibrary.list(scope).forEach((entry) => {
          const option = document.createElement('option');
          option.value = `${scope}:${entry.id}`;
          option.textContent = `${scope}.${entry.name}`;
          option.selected = action.variable?.scope === scope && action.variable?.id === entry.id;
          select.append(option);
        }));
        row.append(remove, badge, label, select);
        const entry = getVictoryActionEntry(action);
        if (entry) {
          row.classList.add('has-value');
          if (entry.type === 'bool') {
            const toggle = document.createElement('button');
            toggle.type = 'button';
            toggle.className = `level-victory-action-bool${action.value === 'true' ? ' is-true' : ''}`;
            toggle.dataset.levelVictoryBool = action.id;
            toggle.dataset.levelVictoryContext = context;
            toggle.textContent = action.value === 'true' ? 'true' : 'false';
            row.append(toggle);
          } else {
            const value = document.createElement('input');
            value.type = 'text';
            value.inputMode = entry.type === 'int' || entry.type === 'float' ? 'decimal' : 'text';
            value.value = action.value ?? '';
            value.dataset.levelVictoryValue = action.id;
            value.dataset.levelVictoryContext = context;
            value.placeholder = entry.type === 'float' ? '小数' : (entry.type === 'int' ? '整数' : '文本');
            row.append(value);
          }
        }
        target.append(row);
      });
    }

    function getVictoryActionById(context, actionId) {
      return getVictoryActions(context).find((action) => action.id === actionId) ?? null;
    }

    function removeVictoryAction(context, actionId) {
      const actions = getVictoryActions(context);
      const index = actions.findIndex((action) => action.id === actionId);
      if (index < 0) return;
      actions.splice(index, 1);
      renderVictoryActions(context);
    }

    function setVictoryActionVariable(context, actionId, value) {
      const action = getVictoryActionById(context, actionId);
      if (!action) return;
      const [scope, id] = String(value ?? '').split(':');
      const entry = scope && id ? variableLibrary?.get(scope, id) : null;
      action.variable = entry ? { scope, id } : null;
      action.value = defaultVictoryActionValue(entry);
      renderVictoryActions(context);
    }

    function setVictoryActionValue(context, actionId, value, normalize = false) {
      const action = getVictoryActionById(context, actionId);
      if (!action) return;
      const entry = getVictoryActionEntry(action);
      action.value = normalize ? normalizeVictoryActionValue(entry, value) : String(value ?? '');
      if (normalize) renderVictoryActions(context);
    }

    function addVictoryAction(context) {
      getVictoryActions(context).push(createVictoryAction());
      renderVictoryActions(context);
    }

    function renderLevelList() {
      elements.levelList.replaceChildren();
      elements.levelPanelEmpty.hidden = levels.length > 0;
      levels.forEach((level) => {
        const row = document.createElement('article');
        row.className = 'level-entry';
        const details = document.createElement('div');
        const name = document.createElement('b');
        name.textContent = level.name;
        const source = document.createElement('small');
        source.textContent = `从文件读取 · ${level.fileName}`;
        details.append(name, source);
        const actions = document.createElement('div');
        actions.className = 'level-entry-actions';
        const edit = document.createElement('button');
        edit.type = 'button';
        edit.dataset.editLevel = level.id;
        edit.title = '编辑关卡';
        edit.textContent = '编辑';
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'is-delete';
        remove.dataset.deleteLevel = level.id;
        remove.textContent = '删除';
        actions.append(edit, remove);
        row.append(details, actions);
        elements.levelList.append(row);
      });
    }

    function resetPendingFile() {
      pendingValidationId += 1;
      pendingFile = null;
      pendingVictoryActions = [];
      elements.levelFileInput.value = '';
      elements.levelFileStatus.textContent = '尚未选择关卡文件';
      elements.levelFileStatus.classList.remove('is-ready');
      elements.confirmLevelFile.disabled = true;
      renderVictoryActions('create');
    }

    async function setPendingFile(files) {
      const validationId = ++pendingValidationId;
      pendingFile = null;
      elements.levelFileStatus.textContent = '正在校验关卡文件…';
      elements.levelFileStatus.classList.remove('is-ready');
      elements.confirmLevelFile.disabled = true;
      const validation = await validateLevelFile(files, validateBetaDiyFile);
      if (validationId !== pendingValidationId) return;
      pendingFile = validation;
      if (!pendingFile.isValid) {
        elements.levelFileStatus.textContent = pendingFile.message;
        elements.levelFileStatus.classList.remove('is-ready');
        elements.confirmLevelFile.disabled = true;
        return;
      }
      elements.levelFileStatus.textContent = `已通过校验：“${pendingFile.fileName}”`;
      elements.levelFileStatus.classList.add('is-ready');
      elements.confirmLevelFile.disabled = false;
    }

    function setCreatePage(page) {
      activePage = page === 'new' ? 'new' : 'file';
      document.querySelectorAll('[data-level-create-page]').forEach((tab) => {
        const isCurrent = tab.dataset.levelCreatePage === activePage;
        tab.classList.toggle('is-active', isCurrent);
        tab.setAttribute('aria-selected', String(isCurrent));
      });
      document.querySelectorAll('[data-level-create-page-content]').forEach((panel) => {
        panel.hidden = panel.dataset.levelCreatePageContent !== activePage;
      });
      elements.confirmLevelFile.hidden = activePage !== 'file';
    }

    function openCreateDialog() {
      resetPendingFile();
      setCreatePage('file');
      if (!elements.levelCreateDialog.open) elements.levelCreateDialog.showModal();
    }

    function closeCreateDialog() {
      if (elements.levelCreateDialog.open) elements.levelCreateDialog.close();
    }

    function resetPendingReplacement() {
      replacementValidationId += 1;
      pendingReplacement = null;
      elements.levelReplacementFileInput.value = '';
      elements.levelReplacementStatus.textContent = '尚未选择替换文件';
      elements.levelReplacementStatus.classList.remove('is-ready');
      elements.confirmLevelReplacement.disabled = true;
    }

    function getEditingLevel() {
      return levels.find((level) => level.id === editingLevelId) ?? null;
    }

    function openEditDialog(levelId) {
      const level = levels.find((entry) => entry.id === levelId);
      if (!level) return;
      editingLevelId = level.id;
      editingVictoryActions = cloneVictoryActions(level.victoryActions);
      editHistoryBefore = captureHistory?.();
      elements.levelEditTitle.textContent = '编辑关卡';
      elements.levelEditName.textContent = level.name;
      elements.levelEditCurrentFile.textContent = `当前文件：${level.fileName}`;
      resetPendingReplacement();
      renderVictoryActions('edit');
      if (!elements.levelEditDialog.open) elements.levelEditDialog.showModal();
    }

    function dismissEditDialog() {
      if (elements.levelEditDialog.open) elements.levelEditDialog.close();
    }

    function commitEditingVictoryActions() {
      const level = getEditingLevel();
      if (!level) return;
      const nextActions = cloneVictoryActions(editingVictoryActions);
      if (JSON.stringify(level.victoryActions ?? []) === JSON.stringify(nextActions)) return;
      levels = levels.map((entry) => entry.id === level.id
        ? Object.freeze({ ...entry, victoryActions: nextActions })
        : entry);
      renderLevelList();
      onMutation?.(editHistoryBefore, { historyLabel: `修改关卡胜利变量 ${level.name}` });
      editHistoryBefore = null;
    }

    function closeEditDialog() {
      commitEditingVictoryActions();
      dismissEditDialog();
    }

    async function setPendingReplacement(files) {
      const validationId = ++replacementValidationId;
      pendingReplacement = null;
      elements.levelReplacementStatus.textContent = '正在校验替换文件…';
      elements.levelReplacementStatus.classList.remove('is-ready');
      elements.confirmLevelReplacement.disabled = true;
      const validation = await validateLevelFile(files, validateBetaDiyFile);
      if (validationId !== replacementValidationId) return;
      pendingReplacement = validation;
      if (!validation.isValid) {
        elements.levelReplacementStatus.textContent = validation.message;
        return;
      }
      elements.levelReplacementStatus.textContent = `已通过校验：“${validation.fileName}”`;
      elements.levelReplacementStatus.classList.add('is-ready');
      elements.confirmLevelReplacement.disabled = false;
    }

    function replaceEditingLevelFile() {
      commitEditingVictoryActions();
      const level = getEditingLevel();
      if (!level || !pendingReplacement?.isValid) return;
      const historyBefore = captureHistory?.();
      const updated = Object.freeze({
        ...level,
        name: pendingReplacement.name,
        fileName: pendingReplacement.fileName,
      });
      levels = levels.map((entry) => entry.id === level.id ? updated : entry);
      renderLevelList();
      dismissEditDialog();
      onMutation?.(historyBefore, { historyLabel: `修改关卡 ${level.name}` });
    }

    function addPendingFile() {
      if (!pendingFile?.isValid) return;
      // [DIY预留-关卡新增历史] 文件内容尚未解析，记录的只是会话内关卡条目及其名称。
      const historyBefore = captureHistory?.();
      const level = Object.freeze({
        id: `level-${nextId++}`,
        name: pendingFile.name,
        fileName: pendingFile.fileName,
        victoryActions: cloneVictoryActions(pendingVictoryActions),
      });
      levels = [...levels, level];
      renderLevelList();
      closeCreateDialog();
      onMutation?.(historyBefore, { historyLabel: `新增关卡 ${level.name}` });
    }

    function getSnapshot() {
      return Object.freeze({
        levels: levels.map((level) => ({ ...level })),
        nextId,
        nextVictoryActionId,
      });
    }

    // [DIY新增-依赖删除清理] 变量删除确认后才调用；只删除无效的胜利变量设置，
    // 由上层把按钮动作与关卡本体合并进同一条工程历史。
    function removeVictoryVariableReferences(scope, variableId) {
      let removedCount = 0;
      levels = levels.map((level) => {
        const nextActions = (level.victoryActions ?? []).filter((action) => {
          const matched = action?.variable?.scope === scope && action?.variable?.id === variableId;
          if (matched) removedCount += 1;
          return !matched;
        });
        return nextActions.length === (level.victoryActions ?? []).length
          ? level
          : Object.freeze({ ...level, victoryActions: nextActions });
      });
      if (removedCount) renderLevelList();
      return removedCount;
    }

    function deleteLevel(levelId) {
      const removed = levels.find((level) => level.id === levelId);
      if (!removed) return false;
      // 依赖警告回调在快照建立后执行，确认后的动作清理与关卡删除会合并为一条历史。
      const historyBefore = captureHistory?.();
      if (beforeDeleteLevel?.(removed) === false) return false;
      levels = levels.filter((level) => level.id !== removed.id);
      renderLevelList();
      onMutation?.(historyBefore, { historyLabel: `删除关卡 ${removed.name}` });
      return true;
    }

    function restoreSnapshot(snapshot) {
      levels = normalizeLevelSnapshot(snapshot);
      const restoredNextId = Number(snapshot?.nextId);
      nextId = Number.isInteger(restoredNextId) && restoredNextId > 0
        ? Math.max(restoredNextId, getNextLevelId(levels))
        : getNextLevelId(levels);
      const restoredNextVictoryActionId = Number(snapshot?.nextVictoryActionId);
      nextVictoryActionId = Number.isInteger(restoredNextVictoryActionId) && restoredNextVictoryActionId > 0
        ? restoredNextVictoryActionId : 1;
      renderLevelList();
      return true;
    }

    function handleFileDrop(event) {
      event.preventDefault();
      elements.levelFileDrop.classList.remove('is-dragging');
      void setPendingFile(event.dataTransfer?.files ?? []);
    }

    function attachEvents() {
      elements.createLevelEntry.addEventListener('click', openCreateDialog);
      elements.closeLevelCreate.addEventListener('click', closeCreateDialog);
      elements.cancelLevelCreate.addEventListener('click', closeCreateDialog);
      elements.chooseLevelFile.addEventListener('click', () => {
        elements.levelFileInput.value = '';
        elements.levelFileInput.click();
      });
      elements.levelFileInput.addEventListener('change', () => void setPendingFile(elements.levelFileInput.files));
      elements.confirmLevelFile.addEventListener('click', addPendingFile);
      elements.addNewLevelVictoryAction.addEventListener('click', () => addVictoryAction('create'));
      elements.addLevelVictoryAction.addEventListener('click', () => addVictoryAction('edit'));

      function handleVictoryActionClick(event) {
        const remove = event.target.closest('[data-level-victory-delete]');
        if (remove) {
          removeVictoryAction(remove.dataset.levelVictoryContext, remove.dataset.levelVictoryDelete);
          return;
        }
        const toggle = event.target.closest('[data-level-victory-bool]');
        if (toggle) {
          const action = getVictoryActionById(toggle.dataset.levelVictoryContext, toggle.dataset.levelVictoryBool);
          if (!action) return;
          setVictoryActionValue(toggle.dataset.levelVictoryContext, action.id, action.value === 'true' ? 'false' : 'true', true);
        }
      }

      function handleVictoryActionChange(event) {
        const target = event.target;
        if (target.matches('[data-level-victory-variable]')) {
          setVictoryActionVariable(target.dataset.levelVictoryContext, target.dataset.levelVictoryVariable, target.value);
        }
        if (target.matches('[data-level-victory-value]')) {
          setVictoryActionValue(target.dataset.levelVictoryContext, target.dataset.levelVictoryValue, target.value, true);
        }
      }

      function handleVictoryActionInput(event) {
        const target = event.target;
        if (target.matches('[data-level-victory-value]')) {
          setVictoryActionValue(target.dataset.levelVictoryContext, target.dataset.levelVictoryValue, target.value);
        }
      }

      [elements.levelCreateVictoryActionList, elements.levelEditVictoryActionList].forEach((list) => {
        list.addEventListener('click', handleVictoryActionClick);
        list.addEventListener('change', handleVictoryActionChange);
        list.addEventListener('input', handleVictoryActionInput);
      });
      elements.levelList.addEventListener('click', (event) => {
        const edit = event.target.closest('[data-edit-level]');
        if (edit) {
          openEditDialog(edit.dataset.editLevel);
          return;
        }
        const remove = event.target.closest('[data-delete-level]');
        if (!remove) return;
        deleteLevel(remove.dataset.deleteLevel);
      });
      elements.closeLevelEdit.addEventListener('click', closeEditDialog);
      elements.cancelLevelEdit.addEventListener('click', closeEditDialog);
      elements.chooseLevelReplacement.addEventListener('click', () => {
        elements.levelReplacementFileInput.value = '';
        elements.levelReplacementFileInput.click();
      });
      elements.levelReplacementFileInput.addEventListener('change', () => void setPendingReplacement(elements.levelReplacementFileInput.files));
      elements.confirmLevelReplacement.addEventListener('click', replaceEditingLevelFile);
      document.querySelectorAll('[data-level-create-page]').forEach((tab) => {
        tab.addEventListener('click', () => setCreatePage(tab.dataset.levelCreatePage));
      });
      elements.levelFileDrop.addEventListener('dragenter', (event) => {
        event.preventDefault();
        elements.levelFileDrop.classList.add('is-dragging');
      });
      elements.levelFileDrop.addEventListener('dragover', (event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
        elements.levelFileDrop.classList.add('is-dragging');
      });
      elements.levelFileDrop.addEventListener('dragleave', (event) => {
        if (!elements.levelFileDrop.contains(event.relatedTarget)) elements.levelFileDrop.classList.remove('is-dragging');
      });
      elements.levelFileDrop.addEventListener('drop', handleFileDrop);
      elements.levelCreateDialog.addEventListener('close', resetPendingFile);
      elements.levelEditDialog.addEventListener('close', () => {
        editingLevelId = null;
        editingVictoryActions = [];
        editHistoryBefore = null;
        resetPendingReplacement();
      });
    }

    renderLevelList();
    return Object.freeze({
      attachEvents,
      getLevels: () => [...levels],
      removeVictoryVariableReferences,
      deleteLevel,
      getSnapshot,
      restoreSnapshot,
    });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, {
    createLevelPanelController,
    isSupportedLevelFileName,
    normalizeLevelSnapshot,
    summarizeLevelFile,
    validateLevelFile,
  });
})();
