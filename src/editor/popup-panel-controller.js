// [DIY新增-弹窗页签控制器] 负责左侧弹窗列表与新建/编辑草稿；只有完整保存时才修改会话数据和工程历史。
// 本阶段不向工程 JSON 写入弹窗字段，也不生成 MessageBox 或运行时回调。
(() => {
  function createPopupPanelController({ elements, captureHistory, onMutation, openActionEditor, beforeDeletePopup } = {}) {
    const library = window.PvzBetaDIYMaker?.popupLibrary;
    if (!library || !elements) throw new Error('Popup panel controller requires popup library and elements');

    let popups = [];
    let nextId = 1;
    let editingId = null;
    let draft = null;

    function clone(value) {
      return structuredClone(value);
    }

    function getPopup(id) {
      return popups.find((entry) => entry.id === String(id)) ?? null;
    }

    function getCurrentConfig(slot) {
      if (!draft || !['single', 'left', 'right'].includes(slot)) return null;
      return draft[slot];
    }

    function updateLengthHints() {
      if (!draft) return;
      const max = library.MAX_CJK_EQUIVALENT_LENGTH;
      const show = (element, value) => {
        if (!element) return;
        const measured = library.measureCjkEquivalentLength(value);
        element.textContent = `${measured / 2} / ${max} 个中文字符`;
        element.classList.toggle('is-over-limit', measured > library.MAX_TEXT_UNITS);
      };
      show(elements.popupTitleCount, draft.title);
      show(elements.popupSingleLabelCount, draft.single.label);
      show(elements.popupLeftLabelCount, draft.left.label);
      show(elements.popupRightLabelCount, draft.right.label);
    }

    function renderActionSummary(slot) {
      const target = elements.popupEditorDialog?.querySelector(`[data-popup-action-summary="${slot}"]`);
      const config = getCurrentConfig(slot);
      if (!target) return;
      const actions = config?.actions ?? [];
      if (!actions.length) {
        target.textContent = '暂无动作';
        target.title = '';
        target.classList.add('is-empty');
        return;
      }
      target.classList.remove('is-empty');
      const counts = new Map();
      actions.forEach((action) => counts.set(action.type, (counts.get(action.type) ?? 0) + 1));
      const summary = [...counts].map(([type, count]) => (count > 1 ? `${type} ×${count}` : type)).join(' · ');
      target.textContent = summary;
      target.title = summary;
    }

    function renderEditor() {
      if (!draft) return;
      elements.popupName.value = draft.name;
      elements.popupTitle.value = draft.title;
      elements.popupText.value = draft.text;
      elements.popupModeSelect.value = String(draft.mode);
      elements.popupSingleLabel.value = draft.single.label;
      elements.popupLeftLabel.value = draft.left.label;
      elements.popupRightLabel.value = draft.right.label;
      elements.popupSingleConfig.hidden = draft.mode !== 0;
      elements.popupDoubleConfig.hidden = draft.mode !== 1;
      elements.popupEditorError.hidden = true;
      elements.popupEditorError.textContent = '';
      renderActionSummary('single');
      renderActionSummary('left');
      renderActionSummary('right');
      updateLengthHints();
    }

    function renderList() {
      const list = elements.popupList;
      if (!list) return;
      list.replaceChildren();
      popups.forEach((popup) => {
        const entry = document.createElement('article');
        entry.className = 'popup-entry';
        entry.dataset.popupId = popup.id;
        const detail = document.createElement('div');
        const title = document.createElement('b');
        title.textContent = popup.name;
        const description = document.createElement('small');
        description.textContent = `${popup.mode === 0 ? '单按钮' : '双按钮'} · ${popup.title || '未填写标题'}`;
        detail.append(title, description);
        const actions = document.createElement('div');
        actions.className = 'popup-entry-actions';
        const edit = document.createElement('button');
        edit.type = 'button';
        edit.dataset.editPopup = popup.id;
        edit.textContent = '编辑';
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'is-delete';
        remove.dataset.deletePopup = popup.id;
        remove.textContent = '删除';
        actions.append(edit, remove);
        entry.append(detail, actions);
        list.append(entry);
      });
      elements.popupPanelEmpty.hidden = popups.length > 0;
    }

    function openEditor(popupId = null) {
      const popup = popupId ? getPopup(popupId) : null;
      editingId = popup?.id ?? null;
      draft = library.normalizePopup(popup ?? {
        id: `popup-${nextId}`,
        name: '',
        mode: 0,
        title: '',
        text: '',
        single: { label: '', actions: [] },
        left: { label: '', actions: [] },
        right: { label: '', actions: [] },
      });
      elements.popupEditorTitle.textContent = editingId ? '编辑弹窗' : '新增弹窗';
      elements.savePopupEditor.textContent = editingId ? '保存修改' : '新增弹窗';
      renderEditor();
      if (!elements.popupEditorDialog.open) elements.popupEditorDialog.showModal();
      queueMicrotask(() => elements.popupName.focus());
    }

    function closeEditor() {
      if (elements.popupEditorDialog.open) elements.popupEditorDialog.close();
    }

    function saveEditor() {
      if (!draft) return false;
      const result = library.validatePopupDraft(draft, { existingNames: popups, excludeId: editingId });
      if (!result.valid) {
        elements.popupEditorError.textContent = result.message;
        elements.popupEditorError.hidden = false;
        elements.popupEditorDialog.querySelector(`[data-popup-field="${result.field}"]`)?.focus();
        return false;
      }
      const before = captureHistory?.();
      const value = { ...result.value, id: editingId ?? `popup-${nextId++}` };
      if (editingId) {
        const index = popups.findIndex((popup) => popup.id === editingId);
        if (index >= 0) popups.splice(index, 1, value);
      } else {
        popups.push(value);
      }
      const label = `${editingId ? '修改' : '新增'}弹窗 ${value.name}`;
      renderList();
      onMutation?.(before, { historyLabel: label });
      closeEditor();
      return true;
    }

    // [DIY弹窗依赖清理] 删除弹窗前由主编辑器扫描动作引用；确认后通过此接口一次清除所有已保存回调的引用。
    function removePopupActionDependencies(predicate, { excludePopupId = null } = {}) {
      let removedCount = 0;
      popups = popups.map((popup) => {
        if (popup.id === excludePopupId) return popup;
        let changed = false;
        const next = clone(popup);
        ['single', 'left', 'right'].forEach((slot) => {
          const before = Array.isArray(next[slot]?.actions) ? next[slot].actions : [];
          const after = before.filter((action) => {
            const matched = predicate(action, popup, slot);
            if (matched) removedCount += 1;
            return !matched;
          });
          if (after.length !== before.length) {
            next[slot].actions = after;
            changed = true;
          }
        });
        return changed ? next : popup;
      });
      if (removedCount) renderList();
      return removedCount;
    }

    function deletePopup(popupId) {
      const popup = getPopup(popupId);
      if (!popup) return false;
      const before = captureHistory?.();
      if (beforeDeletePopup?.(popup) === false) return false;
      popups = popups.filter((entry) => entry.id !== popup.id);
      renderList();
      onMutation?.(before, { historyLabel: `删除弹窗 ${popup.name}` });
      return true;
    }

    function requestActionEdit(slot) {
      const config = getCurrentConfig(slot);
      if (!config || !draft) return;
      openActionEditor?.({
        slot,
        actions: clone(config.actions),
        onCommit: (nextActions) => {
          const target = getCurrentConfig(slot);
          if (!target) return;
          target.actions = clone(nextActions);
          renderActionSummary(slot);
        },
      });
    }

    function updateDraftFromInputs() {
      if (!draft) return;
      elements.popupEditorError.hidden = true;
      elements.popupEditorError.textContent = '';
      draft.name = elements.popupName.value;
      draft.title = elements.popupTitle.value;
      draft.text = elements.popupText.value;
      draft.mode = Number(elements.popupModeSelect.value) === 1 ? 1 : 0;
      draft.single.label = elements.popupSingleLabel.value;
      draft.left.label = elements.popupLeftLabel.value;
      draft.right.label = elements.popupRightLabel.value;
      elements.popupSingleConfig.hidden = draft.mode !== 0;
      elements.popupDoubleConfig.hidden = draft.mode !== 1;
      updateLengthHints();
    }

    function getSnapshot() {
      return { popups: clone(popups), nextId };
    }

    function restoreSnapshot(snapshot) {
      const normalized = library.normalizePopupSnapshot(snapshot);
      if (!normalized) return false;
      popups = normalized.popups;
      nextId = normalized.nextId;
      editingId = null;
      draft = null;
      if (elements.popupEditorDialog.open) elements.popupEditorDialog.close();
      renderList();
      return true;
    }

    function refresh() {
      renderList();
    }

    function attachEvents() {
      elements.createPopupEntry.addEventListener('click', () => openEditor());
      elements.popupList.addEventListener('click', (event) => {
        const edit = event.target.closest('[data-edit-popup]');
        if (edit) return openEditor(edit.dataset.editPopup);
        const remove = event.target.closest('[data-delete-popup]');
        if (remove) deletePopup(remove.dataset.deletePopup);
      });
      elements.popupEditorDialog.addEventListener('input', updateDraftFromInputs);
      elements.popupEditorDialog.addEventListener('change', updateDraftFromInputs);
      elements.popupEditorDialog.addEventListener('click', (event) => {
        if (event.target.closest('[data-close-popup-editor]')) closeEditor();
        const actionButton = event.target.closest('[data-edit-popup-actions]');
        if (actionButton) requestActionEdit(actionButton.dataset.editPopupActions);
      });
      elements.savePopupEditor.addEventListener('click', saveEditor);
      elements.popupEditorDialog.addEventListener('close', () => {
        editingId = null;
        draft = null;
      });
    }

    renderList();
    return Object.freeze({ attachEvents, getSnapshot, restoreSnapshot, refresh, openEditor, deletePopup, getPopups: () => clone(popups), removePopupActionDependencies });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createPopupPanelController });
})();
