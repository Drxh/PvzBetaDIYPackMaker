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
      // 重启后句柄权限可能处于 prompt；这里只展示，点击时才授权或恢复快照。
      entries = entries.filter((entry) => entry?.handle || entry?.cachedDocument);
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
          } catch (error) {
            // 权限失败、取消或临时读取错误都不代表工程已删除，保留记录供重试。
            row.querySelector('small').textContent = `读取失败：${error?.message || '请重新尝试或读取工程文件'}`;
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
