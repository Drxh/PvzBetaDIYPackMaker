(() => {
const databaseName = 'PvzBetaDIYPackMaker';
const storeName = 'resource-binding';
const databaseVersion = 2;
const bindingKey = 'default';

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, databaseVersion);
    request.onupgradeneeded = () => {
      // [DIY工程主页-本地数据库升级] 与最近工程共用同一数据库；保留既有资源绑定记录。
      if (!request.result.objectStoreNames.contains(storeName)) request.result.createObjectStore(storeName);
      if (!request.result.objectStoreNames.contains('recent-projects')) request.result.createObjectStore('recent-projects', { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore(mode, action) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, mode);
    const request = action(transaction.objectStore(storeName));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => database.close();
    transaction.onerror = () => reject(transaction.error);
  });
}

function loadSavedResourceBinding() {
  return withStore('readonly', (store) => store.get(bindingKey));
}

function saveResourceBinding(binding) {
  return withStore('readwrite', (store) => store.put(binding, bindingKey));
}

window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, {
  loadSavedResourceBinding,
  saveResourceBinding,
});
})();
