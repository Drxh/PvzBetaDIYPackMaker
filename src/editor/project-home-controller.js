// [DIY工程主页] 资源与字体准备完成后展示工程入口；只管理主页 UI，读写和工程替换仍由 app.js 统一控制。
(() => {
  function createProjectHomeController({ elements, listRecentProjects, removeRecentProject, onNew, onOpen, onOpenRecent }) {
    function close() {
      document.body.classList.remove('project-home-active');
      elements.projectHome.hidden = true;
    }

    async function renderRecentProjects() {
      const list = elements.projectHomeRecentList;
      if (!list) return;
      list.replaceChildren();
      let entries = [];
      try { entries = await listRecentProjects?.() ?? []; } catch { entries = []; }
      // 主页打开时先验证历史句柄。文件已删除、权限被撤销的记录会移除；
      // 没有句柄的记录来自本机工程缓存，仍可在浏览器重启后直接恢复。
      const availableEntries = [];
      for (const entry of entries) {
        if (!entry.handle && entry.cachedDocument) {
          availableEntries.push(entry);
          continue;
        }
        try {
          await entry.handle?.getFile?.();
          availableEntries.push(entry);
        } catch {
          await removeRecentProject?.(entry.id);
        }
      }
      entries = availableEntries;
      if (!entries.length) {
        const empty = document.createElement('p');
        empty.className = 'project-home-empty';
        empty.textContent = '暂无最近工程';
        list.append(empty);
        return;
      }
      entries.forEach((entry) => {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'project-home-recent-item';
        row.dataset.recentProjectId = entry.id;
        const updated = new Date(entry.updatedAt);
        const time = Number.isNaN(updated.getTime()) ? '' : updated.toLocaleString('zh-CN', { dateStyle: 'medium', timeStyle: 'short' });
        row.innerHTML = `<b></b><small></small>`;
        row.querySelector('b').textContent = entry.name;
        row.querySelector('small').textContent = time ? `最近使用：${time}` : '最近使用的工程';
        row.addEventListener('click', async () => {
          row.disabled = true;
          try {
            const opened = await onOpenRecent?.(entry);
            if (opened) close();
          } catch {
            await removeRecentProject?.(entry.id);
            await renderRecentProjects();
          } finally { row.disabled = false; }
        });
        list.append(row);
      });
    }

    async function open() {
      elements.projectHome.hidden = false;
      document.body.classList.add('project-home-active');
      await renderRecentProjects();
    }

    function attachEvents() {
      elements.projectHomeNew.addEventListener('click', () => onNew?.());
      elements.projectHomeOpen.addEventListener('click', () => onOpen?.());
    }

    return Object.freeze({ open, close, renderRecentProjects, attachEvents });
  }
  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createProjectHomeController });
})();
