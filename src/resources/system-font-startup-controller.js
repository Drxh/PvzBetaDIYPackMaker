(() => {
  // [DIY新增-页面启动系统字体读取控制器] 每次页面打开先展示门禁；实际 queryLocalFonts 只在用户点击按钮的同步调用栈中发起。
  function createSystemFontStartupController({ dialog, trigger, status, readSystemFontFamilies, applyCatalog, fallbackCatalog, onContinue = () => {} }) {
    let readPromise = null;
    let resolvedCatalog = null;
    let continued = false;

    function continueToEditor() {
      if (!resolvedCatalog || continued) return false;
      continued = true;
      if (dialog?.open) dialog.close();
      onContinue(resolvedCatalog);
      return true;
    }

    /* [DIY停用-启动字体读取失败仍允许进入编辑器的旧逻辑]
       旧逻辑会在读取失败时自动应用 fallbackCatalog 并调用 continueToEditor()；
       用户明确要求系统字体未成功读取时不得进入编辑器，因此保留旧实现供追溯，不再注册使用。
    function handleTriggerClick() {
      if (continued || trigger?.disabled) return;
      if (resolvedCatalog) {
        continueToEditor();
        return;
      }
      if (readPromise) return;

      if (trigger) {
        trigger.disabled = true;
        trigger.textContent = '正在读取系统字体…';
      }
      if (status) status.textContent = '正在请求浏览器访问本机安装的字体目录…';

      // [DIY新增-系统字体用户手势调用] 必须直接在此 click 处理器中调用，不得移入定时器、Promise 回调或 await 之后。
      let readResult;
      try {
        readResult = readSystemFontFamilies();
      } catch (error) {
        readResult = Promise.reject(error);
      }

      readPromise = Promise.resolve(readResult)
        .catch(() => fallbackCatalog)
        .then((catalog) => {
          resolvedCatalog = applyCatalog(catalog?.families?.length ? catalog : fallbackCatalog);
          const families = Array.isArray(resolvedCatalog?.families) ? resolvedCatalog.families : [];
          const hasSystemAccess = resolvedCatalog?.source === 'system';
          if (status) {
            status.textContent = hasSystemAccess
              ? `已读取 ${families.length} 个系统字体家族。点击下方按钮进入编辑器。`
              : '未获得系统字体访问权限或浏览器不支持，当前将使用常见字体列表。点击下方按钮继续。';
          }
          if (trigger) {
            trigger.disabled = true;
            trigger.textContent = '读取完成';
          }
          // [DIY新增-字体读取后自动进入] 一次点击完成授权与目录读取；成功或使用后备目录后均自动关闭门禁并继续初始化。
          continueToEditor();
          return resolvedCatalog;
        })
        .catch((error) => {
          if (status) status.textContent = `系统字体目录应用失败：${error?.message || '未知错误'}。请刷新页面重试。`;
          if (trigger) {
            trigger.disabled = true;
            trigger.textContent = '请刷新页面';
          }
          throw error;
        });
      return readPromise;
    }

    */

    // [DIY调整-启动系统字体必须成功] 仅接受非空的真实系统字体目录；拒绝、屏蔽、API 不支持或空目录均留在门禁并允许重试。
    function handleTriggerClick() {
      if (continued || trigger?.disabled) return;
      if (resolvedCatalog) {
        continueToEditor();
        return;
      }
      if (readPromise) return readPromise;

      if (trigger) {
        trigger.disabled = true;
        trigger.textContent = '正在读取系统字体…';
      }
      if (status) status.textContent = '正在读取系统字体…';

      // [DIY新增-系统字体用户手势调用] queryLocalFonts 必须在用户 click 的同步调用栈中发起。
      let readResult;
      try {
        readResult = readSystemFontFamilies();
      } catch {
        return resetForRetry();
      }

      // [DIY新增-系统字体读取成功校验] fallback、空目录与权限拒绝均视为失败，不应用目录、不关闭门禁。
      const attempt = Promise.resolve(readResult)
        .then((catalog) => {
          const families = Array.isArray(catalog?.families) ? catalog.families : [];
          if (catalog?.source !== 'system' || families.length === 0) {
            return resetForRetry();
          }

          const appliedCatalog = applyCatalog(catalog);
          const appliedFamilies = Array.isArray(appliedCatalog?.families) ? appliedCatalog.families : [];
          if (appliedCatalog?.source !== 'system' || appliedFamilies.length === 0) {
            return resetForRetry();
          }

          resolvedCatalog = appliedCatalog;
          if (status) status.textContent = `已成功读取 ${appliedFamilies.length} 个系统字体家族。`;
          if (trigger) {
            trigger.disabled = true;
            trigger.textContent = '读取完成';
          }
          continueToEditor();
          return resolvedCatalog;
        })
        .catch(() => resetForRetry());

      readPromise = attempt;
      return attempt;
    }

    // [DIY新增-系统字体读取失败可重试] 失败时释放本次 Promise 锁并恢复按钮，但绝不调用 onContinue。
    function resetForRetry() {
      readPromise = null;
      if (status) status.textContent = '系统字体读取失败，请重新读取。';
      if (trigger) {
        trigger.disabled = false;
        trigger.textContent = '重新读取系统字体';
      }
      return null;
    }

    function open() {
      if (dialog && !dialog.open) dialog.showModal();
    }

    trigger?.addEventListener('click', handleTriggerClick);
    // [DIY新增-启动字体门禁不可跳过] 用户必须完成一次读取尝试或明确接受后备字体，Escape 不能绕过页面启动流程。
    dialog?.addEventListener('cancel', (event) => event.preventDefault());

    return Object.freeze({ open, continueToEditor, getCatalog: () => resolvedCatalog, getReadPromise: () => readPromise });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createSystemFontStartupController });
})();
