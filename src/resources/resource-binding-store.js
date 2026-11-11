(() => {
const databaseName = 'PvzBetaDIYPackMaker';
const storeName = 'resource-binding';
const bindingKey = 'default';

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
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
