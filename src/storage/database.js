import { APP_CONFIG } from '../config/env.js';

const STORES = ['items', 'recipes', 'projects', 'meta', 'gameContexts'];

let dbPromise = null;
let activeDriver = 'indexeddb';

function supportsIndexedDB() {
  try {
    return typeof globalThis.indexedDB !== 'undefined' && globalThis.indexedDB !== null;
  } catch {
    return false;
  }
}

export async function openDatabase() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    if (!supportsIndexedDB()) {
      activeDriver = 'localstorage';
      resolve(null);
      return;
    }

    try {
      const request = globalThis.indexedDB.open(APP_CONFIG.dbName, APP_CONFIG.dbVersion);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains('items')) {
          db.createObjectStore('items', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('recipes')) {
          db.createObjectStore('recipes', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('projects')) {
          db.createObjectStore('projects', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('gameContexts')) {
          db.createObjectStore('gameContexts', { keyPath: 'contextKey' });
        }
      };

      request.onsuccess = () => {
        activeDriver = 'indexeddb';
        resolve(request.result);
      };

      request.onerror = () => {
        activeDriver = 'localstorage';
        resolve(null);
      };

      request.onblocked = () => {
        activeDriver = 'localstorage';
        resolve(null);
      };
    } catch {
      activeDriver = 'localstorage';
      resolve(null);
    }
  });

  return dbPromise;
}

function readLocalFallback() {
  try {
    const raw = globalThis.localStorage?.getItem(APP_CONFIG.storageFallbackKey);
    if (!raw) return { items: [], recipes: [], projects: [], meta: {}, gameContexts: {} };
    const parsed = JSON.parse(raw);
    return {
      items: Array.isArray(parsed.items) ? parsed.items : [],
      recipes: Array.isArray(parsed.recipes) ? parsed.recipes : [],
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      meta: typeof parsed.meta === 'object' && parsed.meta ? parsed.meta : {},
      gameContexts: typeof parsed.gameContexts === 'object' && parsed.gameContexts ? parsed.gameContexts : {},
    };
  } catch {
    return { items: [], recipes: [], projects: [], meta: {}, gameContexts: {} };
  }
}

function writeLocalFallback(data) {
  try {
    globalThis.localStorage?.setItem(APP_CONFIG.storageFallbackKey, JSON.stringify(data));
  } catch {
    // Ignore storage quota failures gracefully
  }
}

function runTx(db, storeName, mode, operation) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    const req = operation(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error(`Database error in ${storeName}`));
  });
}

export async function getRecord(storeName, key) {
  const db = await openDatabase();
  if (!db) {
    const fallback = readLocalFallback();
    if (storeName === 'meta') {
      return key in fallback.meta ? { key, value: fallback.meta[key] } : null;
    }
    if (storeName === 'gameContexts') {
      return fallback.gameContexts[key] || null;
    }
    return (fallback[storeName] || []).find((r) => r.id === key) || null;
  }
  return runTx(db, storeName, 'readonly', (store) => store.get(key));
}

export async function getAllRecords(storeName) {
  const db = await openDatabase();
  if (!db) {
    const fallback = readLocalFallback();
    if (storeName === 'meta') {
      return Object.entries(fallback.meta).map(([key, value]) => ({ key, value }));
    }
    if (storeName === 'gameContexts') {
      return Object.values(fallback.gameContexts);
    }
    return fallback[storeName] || [];
  }
  return runTx(db, storeName, 'readonly', (store) => store.getAll());
}

export async function putRecord(storeName, record) {
  const db = await openDatabase();
  if (!db) {
    const fallback = readLocalFallback();
    if (storeName === 'meta') {
      fallback.meta[record.key] = record.value;
    } else if (storeName === 'gameContexts') {
      fallback.gameContexts[record.contextKey] = record;
    } else {
      const list = fallback[storeName] || [];
      const idx = list.findIndex((r) => r.id === record.id);
      if (idx >= 0) list[idx] = record;
      else list.push(record);
      fallback[storeName] = list;
    }
    writeLocalFallback(fallback);
    return record;
  }
  await runTx(db, storeName, 'readwrite', (store) => store.put(record));
  return record;
}

export async function deleteRecord(storeName, key) {
  const db = await openDatabase();
  if (!db) {
    const fallback = readLocalFallback();
    if (storeName === 'meta') {
      delete fallback.meta[key];
    } else if (storeName === 'gameContexts') {
      delete fallback.gameContexts[key];
    } else {
      fallback[storeName] = (fallback[storeName] || []).filter((r) => r.id !== key);
    }
    writeLocalFallback(fallback);
    return;
  }
  await runTx(db, storeName, 'readwrite', (store) => store.delete(key));
}

export async function checkDatabaseHealth() {
  const start = performance.now();
  try {
    const db = await openDatabase();
    if (!db) {
      const fallback = readLocalFallback();
      const recordCount = Object.keys(fallback.gameContexts || {}).length;
      return {
        connected: true,
        driver: 'localStorage',
        recordCount,
        latencyMs: Math.round((performance.now() - start) * 10) / 10,
      };
    }
    const contexts = await getAllRecords('gameContexts');
    return {
      connected: true,
      driver: activeDriver === 'indexeddb' ? 'IndexedDB' : 'localStorage',
      recordCount: contexts.length,
      latencyMs: Math.round((performance.now() - start) * 10) / 10,
    };
  } catch {
    return {
      connected: false,
      driver: 'Offline',
      recordCount: 0,
      latencyMs: 0,
    };
  }
}

export { STORES };
