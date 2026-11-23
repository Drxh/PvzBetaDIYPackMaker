// [DIY新增-Scenes 独立交互控制器] 显式管理场景弹层、行内按钮冒泡和关闭时机；不保存或修改 Scene 节点数据。
(() => {
  function createSceneMenuController({
    document,
    root,
    trigger,
    panel,
    sceneList,
    prevButton,
    nextButton,
    createButton,
    createDialog,
    renameDialog,
    switchScene,
    renameScene,
    createScene,
    setDefaultScene,
    // [DIY新增-场景删除回调] 删除动作委托给场景状态模块与 app 层的画布同步回调。
    deleteScene,
    changePage,
    refreshMenu,
    onOpen,
  }) {
    if (!document || !root || !trigger || !panel || !sceneList) {
      throw new Error('Scenes menu requires its document, container, trigger, panel and list');
    }
    let isOpen = false;
    let bound = false;

    // [DIY新增-Scenes 菜单状态] 使用显式 hidden 与 aria-expanded；不依赖 details/open 的浏览器默认切换。
    function setOpen(value) {
      isOpen = Boolean(value);
      panel.hidden = !isOpen;
      trigger.setAttribute('aria-expanded', String(isOpen));
      root.classList.toggle('is-open', isOpen);
      return isOpen;
    }

    // [DIY新增-Scenes 菜单开启] 展开时刷新当前页及触发器状态；允许与网格/吸附菜单互斥。
    function open() {
      if (isOpen) return true;
      onOpen?.();
      refreshMenu?.();
      return setOpen(true);
    }

    // [DIY新增-Scenes 菜单关闭] 只隐藏菜单面板，不触碰当前场景或新建/重命名 dialog。
    function close() { return setOpen(false); }
    function toggle() { return isOpen ? close() : open(); }

    // [DIY新增-Scenes 管理按钮冒泡保护] pointerdown 与 click 都阻断向画布及 document 传播。
    function stopEvent(event) { event.stopPropagation(); }

    // [DIY新增-Scenes 行内操作分流] 每种按钮有唯一职责；dialog 必须在菜单收起后打开。
    function handleListClick(event) {
      stopEvent(event);
      const renameButton = event.target.closest('[data-rename-scene]');
      if (renameButton && sceneList.contains(renameButton)) {
        if (!renameButton.disabled) {
          close();
          renameScene?.(renameButton.dataset.renameScene);
        }
        return;
      }
      const defaultButton = event.target.closest('[data-set-default-scene]');
      if (defaultButton && sceneList.contains(defaultButton)) {
        if (!defaultButton.disabled) setDefaultScene?.(defaultButton.dataset.setDefaultScene);
        return;
      }
      // [DIY新增-删除场景独立分流] 删除按钮只调用删除回调并刷新菜单，不执行场景切换或默认场景操作。
      const deleteButton = event.target.closest('[data-delete-scene]');
      if (deleteButton && sceneList.contains(deleteButton)) {
        if (!deleteButton.disabled) {
          const deleted = deleteScene?.(deleteButton.dataset.deleteScene);
          if (deleted) refreshMenu?.();
        }
        return;
      }
      const sceneButton = event.target.closest('[data-switch-scene]');
      if (sceneButton && sceneList.contains(sceneButton) && !sceneButton.disabled) {
        if (switchScene?.(sceneButton.dataset.switchScene)) close();
      }
    }

    // [DIY新增-Scenes 菜单独立事件] 翻页不关闭面板、不切换场景；新增先关闭面板再打开弹窗。
    function handlePanelClick(event) {
      stopEvent(event);
      if (event.target.closest('[data-rename-scene], [data-set-default-scene], [data-delete-scene], [data-switch-scene]')) {
        return handleListClick(event);
      }
      if (event.target.closest('#scenePagePrev')) {
        if (!prevButton?.disabled) changePage?.(-1);
        return;
      }
      if (event.target.closest('#scenePageNext')) {
        if (!nextButton?.disabled) changePage?.(1);
        return;
      }
      if (event.target.closest('#sceneCreateEntry') && !createButton?.disabled) {
        close();
        createScene?.();
      }
    }

    // [DIY新增-删除按钮指针事件隔离] 删除按钮的 pointerdown 在列表层独立截断，不会触发 document 外部关闭。
    function handleListPointerDown(event) {
      const deleteButton = event.target.closest('[data-delete-scene]');
      if (deleteButton && sceneList.contains(deleteButton)) stopEvent(event);
    }

    // [DIY新增-Scenes 外部点击隔离] 只有 root 外部的 pointerdown/click 才关闭菜单；弹窗不受影响。
    function handleOutside(event) {
      if (isOpen && !root.contains(event.target)) close();
    }

    // [DIY新增-Scenes Escape 保护] dialog 已开启时将 Escape 交还原生弹窗，不干涉其关闭流程。
    function handleEscape(event) {
      if (event.key !== 'Escape') return;
      if (createDialog?.open || renameDialog?.open) return;
      if (!isOpen) return;
      close();
      event.preventDefault();
      event.stopPropagation();
    }

    // [DIY新增-Scenes 事件一次性绑定] 所有行内操作以委托方式绑定，重绘列表后仍有效。
    function bind() {
      if (bound) return;
      bound = true;
      trigger.addEventListener('pointerdown', stopEvent);
      trigger.addEventListener('click', (event) => { stopEvent(event); toggle(); });
      panel.addEventListener('pointerdown', stopEvent);
      // [DIY新增-删除按钮独立 pointerdown 绑定] 删除操作先在列表层阻止传播，防止误触 document/画布逻辑。
      sceneList.addEventListener('pointerdown', handleListPointerDown);
      panel.addEventListener('click', handlePanelClick);
      document.addEventListener('pointerdown', handleOutside);
      document.addEventListener('click', handleOutside);
      document.addEventListener('keydown', handleEscape, true);
      setOpen(false);
    }

    return Object.freeze({ bind, open, close, toggle, get isOpen() { return isOpen; } });
  }
  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createSceneMenuController });
})();
