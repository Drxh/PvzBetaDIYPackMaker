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
  // [DIY修复-关卡胜利变量持久化] 已保存的关卡不允许带无变量引用的空动作；
  // 编辑草稿可暂时保留空行，最终保存时再通过此函数过滤。
  function normalizeVictoryActions(actions) {
    return (Array.isArray(actions) ? actions : [])
      .filter((action) => action?.type === '设置变量'
        && String(action.id ?? '').trim()
        && String(action.variable?.scope ?? '').trim()
        && String(action.variable?.id ?? '').trim())
      .map((action) => Object.freeze({
        id: String(action.id),
        type: '设置变量',
        variable: action.variable?.scope && action.variable?.id
          ? { scope: String(action.variable.scope), id: String(action.variable.id) } : null,
        value: String(action.value ?? ''),
      }));
  }

  // [DIY导出-关卡差异持久化] Feature.patches 是相对 Hook 内置 NormalDIY 的紧凑差异，
  // 可安全写入工程 JSON 和历史；完整 βdiy 原文件始终不属于工程数据。
  function normalizeDiyPatches(patches) {
    return (Array.isArray(patches) ? patches : [])
      .filter((patch) => Number.isInteger(Number(patch?.offset)) && Number(patch.offset) >= 0
        && Array.isArray(patch?.bytes) && patch.bytes.length > 0)
      .map((patch) => Object.freeze({
        offset: Number(patch.offset),
        bytes: Object.freeze(patch.bytes.map((value) => Number(value)).filter((value) => Number.isInteger(value) && value >= 0 && value <= 0xff)),
      }))
      .filter((patch) => patch.bytes.length > 0);
  }

  // [DIY导出-关卡稳定编号] 运行时关卡名是存档与 Hook 的唯一键，不能再跟随可读名称变化。
  // 旧工程没有该字段时按原列表顺序补齐，后续新增只递增而不会复用已删除关卡的编号。
  const REGISTRATION_ID_PATTERN = /^LeveL_([1-9]\d*)$/u;

  function parseRegistrationNumber(value) {
    const match = REGISTRATION_ID_PATTERN.exec(String(value ?? '').trim());
    return match ? Number(match[1]) : 0;
  }

  function normalizeRegistrationId(value) {
    const text = String(value ?? '').trim();
    return REGISTRATION_ID_PATTERN.test(text) ? text : null;
  }

  function normalizeLevelSnapshot(snapshot) {
    const entries = Array.isArray(snapshot?.levels) ? snapshot.levels : [];
    const usedRegistrationIds = new Set();
    let fallbackRegistrationNumber = 1;
    return entries
      .filter((entry) => entry && String(entry.id ?? '').trim() && String(entry.name ?? '').trim())
      .map((entry) => {
        let registrationId = normalizeRegistrationId(entry.registrationId);
        if (!registrationId || usedRegistrationIds.has(registrationId)) {
          while (usedRegistrationIds.has(`LeveL_${fallbackRegistrationNumber}`)) fallbackRegistrationNumber += 1;
          registrationId = `LeveL_${fallbackRegistrationNumber++}`;
        }
        usedRegistrationIds.add(registrationId);
        fallbackRegistrationNumber = Math.max(fallbackRegistrationNumber, parseRegistrationNumber(registrationId) + 1);
        return Object.freeze({
          id: String(entry.id).trim(),
          name: String(entry.name).trim(),
          fileName: String(entry.fileName ?? '').trim(),
          registrationId,
          // 缺省字段兼容导出功能之前保存的旧工程；空数组表示已确认与 NormalDIY 完全一致。
          ...(Array.isArray(entry.diyPatches) ? { diyPatches: normalizeDiyPatches(entry.diyPatches) } : {}),
          victoryActions: normalizeVictoryActions(entry.victoryActions),
        });
      });
  }

  // [DIY修复-关卡胜利变量引用解析] 变量 ID 本身包含冒号（例如 variable:1），
  // 只能按第一个冒号拆分分区与 ID，不能使用 split(':') 丢失 ID 后半段。
  function parseVictoryVariableReference(value) {
    const text = String(value ?? '');
    const separatorIndex = text.indexOf(':');
    if (separatorIndex <= 0 || separatorIndex >= text.length - 1) return null;
    return {
      scope: text.slice(0, separatorIndex),
      id: text.slice(separatorIndex + 1),
    };
  }

  function getNextLevelId(levels) {
    const largestId = levels.reduce((largest, level) => {
      const match = /^level-(\d+)$/.exec(level.id);
      return match ? Math.max(largest, Number(match[1])) : largest;
    }, 0);
    return largestId + 1;
  }

  function getNextRegistrationNumber(levels) {
    return levels.reduce((largest, level) => Math.max(largest, parseRegistrationNumber(level.registrationId)), 0) + 1;
  }

  function createLevelPanelController({ elements, variableLibrary, captureHistory, onMutation, validateBetaDiyFile, createDiyDifferencePatches, beforeDeleteLevel, openVariableEditor }) {
    let levels = [];
    // [DIY导出-旧工程文件回退] 新关卡会立刻持久化 diyPatches；此 Map 只兼容旧工程
    // 尚未保存差异时的一次性导出回退，不能写入工程 JSON 或历史。
    const sourceFilesByLevelId = new Map();
    let pendingFile = null;
    let activePage = 'file';
    let nextId = 1;
    let nextRegistrationNumber = 1;
    let pendingValidationId = 0;
    let editingLevelId = null;
    let pendingReplacement = null;
    let replacementValidationId = 0;
    let pendingVictoryActions = [];
    let editingVictoryActions = [];
    let editHistoryBefore = null;
    let nextVictoryActionId = 1;

    // [DIY关卡编号编辑] 默认锁住运行时 ID；解除锁后明确告知它会影响存档与关卡注册。
    function updateRegistrationIdControl(context, locked) {
      const isEdit = context === 'edit';
      const input = isEdit ? elements.levelEditRegistrationId : elements.levelCreateRegistrationId;
      const toggle = isEdit ? elements.toggleLevelEditRegistrationLock : elements.toggleLevelCreateRegistrationLock;
      const warning = isEdit ? elements.levelEditRegistrationWarning : elements.levelCreateRegistrationWarning;
      input.disabled = locked;
      toggle.textContent = locked ? '🔒' : '🔓';
      toggle.setAttribute('aria-label', locked ? '解除关卡编号锁定' : '锁定关卡编号');
      toggle.title = locked ? '解除锁定后可修改' : '锁定关卡编号';
      warning.hidden = locked;
    }

    function validateRegistrationId(value, currentLevelId = null, context = 'create') {
      const registrationId = normalizeRegistrationId(value);
      const message = !registrationId
        ? '关卡编号必须为 LeveL_数字'
        : levels.some((level) => level.registrationId === registrationId && level.id !== currentLevelId)
          ? '关卡编号已被使用'
          : '';
      const target = context === 'edit' ? elements.levelEditRegistrationError : elements.levelCreateRegistrationError;
      target.textContent = message;
      target.hidden = !message;
      return message ? null : registrationId;
    }

    function resetCreateRegistrationId() {
      elements.levelCreateRegistrationId.value = `LeveL_${nextRegistrationNumber}`;
      elements.levelCreateRegistrationError.hidden = true;
      updateRegistrationIdControl('create', true);
    }

    function createVictoryAction() {
      return { id: `level-victory-action:${nextVictoryActionId++}`, type: '设置变量', variable: null, value: '' };
    }

    // [DIY修复-关卡胜利变量草稿] 编辑中的行必须是可变草稿；旧实现复用了冻结的持久化对象，
    // 导致选择变量和填写数值看似操作成功、实际没有写入。
    function cloneVictoryActionDrafts(actions) {
      return (Array.isArray(actions) ? structuredClone(actions) : [])
        .filter((action) => action?.type === '设置变量' && String(action.id ?? '').trim())
        .map((action) => ({
          id: String(action.id),
          type: '设置变量',
          variable: action.variable?.scope && action.variable?.id
            ? { scope: String(action.variable.scope), id: String(action.variable.id) } : null,
          value: String(action.value ?? ''),
        }));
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
        const createVariable = document.createElement('button');
        createVariable.type = 'button';
        createVariable.className = 'level-victory-action-create-variable';
        createVariable.dataset.levelVictoryCreateVariable = action.id;
        createVariable.dataset.levelVictoryContext = context;
        createVariable.textContent = '＋ 新建变量';
        row.append(remove, badge, label, select, createVariable);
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
      const reference = parseVictoryVariableReference(value);
      const entry = reference ? variableLibrary?.get(reference.scope, reference.id) : null;
      action.variable = entry ? { scope: reference.scope, id: entry.id } : null;
      action.value = defaultVictoryActionValue(entry);
      renderVictoryActions(context);
    }

    // [DIY修复-关卡胜利变量新建] 变量由既有编辑器真实保存，先写全局“新增变量”历史，
    // 再回填关卡草稿；编辑关卡的历史基线随之推进，最终顺序固定为“新增变量 → 修改关卡”。
    function createVictoryActionVariable(context, actionId) {
      const action = getVictoryActionById(context, actionId);
      if (!action || typeof openVariableEditor !== 'function') return;
      const scope = action.variable?.scope || 'Save';
      openVariableEditor(scope, null, {
        onSaved: (saved) => {
          const entry = Array.isArray(saved) ? saved[0] : saved;
          const current = getVictoryActionById(context, actionId);
          if (!entry || !current) return;
          current.variable = { scope, id: entry.id };
          current.value = defaultVictoryActionValue(entry);
          if (context === 'edit') editHistoryBefore = captureHistory?.() ?? editHistoryBefore;
          renderVictoryActions(context);
        },
      });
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
      resetCreateRegistrationId();
      renderVictoryActions('create');
    }

    async function setPendingFile(files) {
      const sourceFile = Array.from(files ?? []).find((entry) => entry && typeof entry.name === 'string') ?? null;
      const validationId = ++pendingValidationId;
      pendingFile = null;
      elements.levelFileStatus.textContent = '正在校验关卡文件…';
      elements.levelFileStatus.classList.remove('is-ready');
      elements.confirmLevelFile.disabled = true;
      const validation = await validateLevelFile(files, validateBetaDiyFile);
      if (validationId !== pendingValidationId) return;
      let diyPatches = null;
      if (validation?.isValid && sourceFile && typeof createDiyDifferencePatches === 'function') {
        try {
          diyPatches = createDiyDifferencePatches(await sourceFile.arrayBuffer());
        } catch (error) {
          pendingFile = Object.freeze({ ...validation, isValid: false, sourceFile: null, message: error?.message || '无法生成关卡差异' });
          elements.levelFileStatus.textContent = pendingFile.message;
          elements.levelFileStatus.classList.remove('is-ready');
          elements.confirmLevelFile.disabled = true;
          return;
        }
      }
      pendingFile = Object.freeze({ ...validation, sourceFile: validation?.isValid ? sourceFile : null, diyPatches });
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
      // 保存动作始终可用：用户可能只修改胜利变量而不替换关卡文件。
      elements.confirmLevelReplacement.disabled = false;
    }

    function getEditingLevel() {
      return levels.find((level) => level.id === editingLevelId) ?? null;
    }

    function openEditDialog(levelId) {
      const level = levels.find((entry) => entry.id === levelId);
      if (!level) return;
      editingLevelId = level.id;
      editingVictoryActions = cloneVictoryActionDrafts(level.victoryActions);
      editHistoryBefore = captureHistory?.();
      elements.levelEditTitle.textContent = '编辑关卡';
      elements.levelEditName.textContent = level.name;
      elements.levelEditCurrentFile.textContent = `当前文件：${level.fileName}`;
      elements.levelEditRegistrationId.value = level.registrationId;
      elements.levelEditRegistrationError.hidden = true;
      updateRegistrationIdControl('edit', true);
      resetPendingReplacement();
      renderVictoryActions('edit');
      if (!elements.levelEditDialog.open) elements.levelEditDialog.showModal();
    }

    function dismissEditDialog() {
      if (elements.levelEditDialog.open) elements.levelEditDialog.close();
    }

    // [DIY修复-关卡编辑提交] 只有“保存”才将草稿一次性写回关卡；取消、关闭和 Escape 一律丢弃草稿。
    function saveEditingLevel() {
      const level = getEditingLevel();
      if (!level) return false;
      const registrationId = validateRegistrationId(elements.levelEditRegistrationId.value, level.id, 'edit');
      if (!registrationId) return false;
      const nextActions = normalizeVictoryActions(editingVictoryActions);
      const hasReplacement = Boolean(pendingReplacement?.isValid);
      const updated = Object.freeze({
        ...level,
        registrationId,
        victoryActions: nextActions,
        ...(hasReplacement ? {
          name: pendingReplacement.name,
          fileName: pendingReplacement.fileName,
          diyPatches: pendingReplacement.diyPatches ?? [],
        } : {}),
      });
      if (JSON.stringify(level) === JSON.stringify(updated)) {
        dismissEditDialog();
        return false;
      }
      levels = levels.map((entry) => entry.id === level.id ? updated : entry);
      if (hasReplacement && pendingReplacement?.sourceFile) sourceFilesByLevelId.set(level.id, pendingReplacement.sourceFile);
      renderLevelList();
      const registrationChanged = level.registrationId !== updated.registrationId;
      onMutation?.(editHistoryBefore, {
        historyLabel: hasReplacement || registrationChanged ? `修改关卡 ${updated.name}` : `修改关卡胜利变量 ${level.name}`,
      });
      editHistoryBefore = null;
      dismissEditDialog();
      return true;
    }

    function closeEditDialog() {
      dismissEditDialog();
    }

    async function setPendingReplacement(files) {
      const sourceFile = Array.from(files ?? []).find((entry) => entry && typeof entry.name === 'string') ?? null;
      const validationId = ++replacementValidationId;
      pendingReplacement = null;
      elements.levelReplacementStatus.textContent = '正在校验替换文件…';
      elements.levelReplacementStatus.classList.remove('is-ready');
      elements.confirmLevelReplacement.disabled = false;
      const validation = await validateLevelFile(files, validateBetaDiyFile);
      if (validationId !== replacementValidationId) return;
      let diyPatches = null;
      if (validation?.isValid && sourceFile && typeof createDiyDifferencePatches === 'function') {
        try {
          diyPatches = createDiyDifferencePatches(await sourceFile.arrayBuffer());
        } catch (error) {
          pendingReplacement = Object.freeze({ ...validation, isValid: false, sourceFile: null, message: error?.message || '无法生成关卡差异' });
          elements.levelReplacementStatus.textContent = pendingReplacement.message;
          return;
        }
      }
      pendingReplacement = Object.freeze({ ...validation, sourceFile: validation?.isValid ? sourceFile : null, diyPatches });
      if (!validation.isValid) {
        elements.levelReplacementStatus.textContent = validation.message;
        return;
      }
      elements.levelReplacementStatus.textContent = `已通过校验：“${validation.fileName}”`;
      elements.levelReplacementStatus.classList.add('is-ready');
    }

    function addPendingFile() {
      if (!pendingFile?.isValid) return;
      const registrationId = validateRegistrationId(elements.levelCreateRegistrationId.value, null, 'create');
      if (!registrationId) return;
      // [DIY预留-关卡新增历史] 文件内容尚未解析，记录的只是会话内关卡条目及其名称。
      const historyBefore = captureHistory?.();
      const levelId = `level-${nextId++}`;
      const level = Object.freeze({
        id: levelId,
        registrationId,
        name: pendingFile.name,
        fileName: pendingFile.fileName,
        // 新建关卡即保存差异；之后工程重新读取也不需要浏览器重新授权文件。
        diyPatches: pendingFile.diyPatches ?? [],
        victoryActions: normalizeVictoryActions(pendingVictoryActions),
      });
      if (pendingFile.sourceFile) sourceFilesByLevelId.set(levelId, pendingFile.sourceFile);
      levels = [...levels, level];
      nextRegistrationNumber = Math.max(nextRegistrationNumber, parseRegistrationNumber(registrationId) + 1);
      renderLevelList();
      closeCreateDialog();
      onMutation?.(historyBefore, { historyLabel: `新增关卡 ${level.name}` });
    }

    function getSnapshot() {
      return Object.freeze({
        levels: levels.map((level) => ({ ...level })),
        nextId,
        nextRegistrationNumber,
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
      const restoredNextRegistrationNumber = Number(snapshot?.nextRegistrationNumber);
      nextRegistrationNumber = Number.isInteger(restoredNextRegistrationNumber) && restoredNextRegistrationNumber > 0
        ? Math.max(restoredNextRegistrationNumber, getNextRegistrationNumber(levels))
        : getNextRegistrationNumber(levels);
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
      elements.toggleLevelCreateRegistrationLock.addEventListener('click', () => {
        updateRegistrationIdControl('create', !elements.levelCreateRegistrationId.disabled);
      });
      elements.toggleLevelEditRegistrationLock.addEventListener('click', () => {
        updateRegistrationIdControl('edit', !elements.levelEditRegistrationId.disabled);
      });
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
          return;
        }
        const createVariable = event.target.closest('[data-level-victory-create-variable]');
        if (createVariable) createVictoryActionVariable(createVariable.dataset.levelVictoryContext, createVariable.dataset.levelVictoryCreateVariable);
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
      elements.confirmLevelReplacement.addEventListener('click', saveEditingLevel);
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
      // 仅给资源包导出器读取本次用户已选择的关卡文件；工程持久化与历史均不暴露 File 对象。
      getLevelSourceFile: (levelId) => sourceFilesByLevelId.get(String(levelId)) ?? null,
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
    normalizeDiyPatches,
    summarizeLevelFile,
    validateLevelFile,
    parseVictoryVariableReference,
  });
})();
