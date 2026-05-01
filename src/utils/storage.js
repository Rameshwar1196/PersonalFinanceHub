/**
 * LocalStorage wrapper — all data keyed under "pfh_"
 * User data is further scoped under "pfh_<user>_" via setUser().
 * When backend is available, data is persisted there on every write
 * and loaded from there on login so data survives across any browser.
 */
const Storage = (() => {
  const SYS_PREFIX = 'pfh_';
  const LEGACY_DATA_KEYS = [
    'expenses',
    'budgets',
    'budget_income',
    'savings_goals',
    'bills',
    'architecture_phase_checklist',
  ];
  let userPrefix = SYS_PREFIX;
  let syncPending = false;
  let backendOnline = false;
  let reconnectTimer = null;
  let unsyncedChanges = false;
  let syncState = 'idle';

  function emitSyncStatus(state, label) {
    syncState = state;
    window.dispatchEvent(new CustomEvent('pfh:sync-status', {
      detail: { state, label: label || getSyncLabel(state) },
    }));
  }

  function getSyncLabel(state) {
    switch (state) {
      case 'loading': return 'Loading cloud data';
      case 'syncing': return 'Saving changes';
      case 'synced': return 'All changes saved';
      case 'pending': return 'Saved locally, waiting for server';
      case 'offline': return 'Offline, waiting to reconnect';
      default: return 'Sync idle';
    }
  }

  function setUser(email) {
    if (email) {
      const segment = email.toLowerCase().replace(/[^a-z0-9]/g, '_');
      userPrefix = SYS_PREFIX + segment + '_';
      migrateLegacyData();
      emitSyncStatus('idle');
    } else {
      userPrefix = SYS_PREFIX;
      backendOnline = false;
      unsyncedChanges = false;
      emitSyncStatus('idle');
    }
  }

  function migrateLegacyData() {
    const legacyEntries = LEGACY_DATA_KEYS
      .map(key => [key, localStorage.getItem(SYS_PREFIX + key)])
      .filter(([, raw]) => raw !== null);

    if (!legacyEntries.length) return;

    legacyEntries.forEach(([key, raw]) => {
      const scopedKey = userPrefix + key;
      if (localStorage.getItem(scopedKey) === null) {
        localStorage.setItem(scopedKey, raw);
      }
      localStorage.removeItem(SYS_PREFIX + key);
    });
  }

  function get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(userPrefix + key);
      return raw !== null ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function set(key, value) {
    try {
      localStorage.setItem(userPrefix + key, JSON.stringify(value));
      scheduleSyncToBackend();
    } catch (e) {
      console.error('Storage write failed:', e);
    }
  }

  function remove(key) {
    localStorage.removeItem(userPrefix + key);
    scheduleSyncToBackend();
  }

  function clear() {
    Object.keys(localStorage)
      .filter(k => k.startsWith(userPrefix))
      .forEach(k => localStorage.removeItem(k));
  }

  function getUserDataSnapshot() {
    const snapshot = {};
    const prefixLen = userPrefix.length;
    Object.keys(localStorage)
      .filter(k => k.startsWith(userPrefix))
      .forEach(k => {
        try {
          snapshot[k.slice(prefixLen)] = JSON.parse(localStorage.getItem(k));
        } catch {}
      });
    return snapshot;
  }

  function scheduleSyncToBackend() {
    if (syncPending) return;
    if (!window.ApiService || !ApiService.isAuthenticated()) return;
    if (!backendOnline) {
      unsyncedChanges = true;
      emitSyncStatus('pending');
      return;
    }
    syncPending = true;
    emitSyncStatus('syncing');
    setTimeout(() => {
      syncPending = false;
      const snapshot = getUserDataSnapshot();
      ApiService.saveUserData(snapshot).then(() => {
        unsyncedChanges = false;
        emitSyncStatus('synced');
      }).catch(err => {
        console.warn('Background data sync failed:', err);
        unsyncedChanges = true;
        backendOnline = false;
        emitSyncStatus('offline');
        startReconnectWatch();
      });
    }, 500);
  }

  function startReconnectWatch() {
    if (reconnectTimer) return;
    reconnectTimer = setInterval(() => {
      if (!window.ApiService || !ApiService.isAuthenticated()) return;
      const healthUrl = window.ApiService.getHealthUrl
        ? window.ApiService.getHealthUrl()
        : 'http://localhost:4000/api/health';
      fetch(healthUrl, {
        method: 'GET',
        signal: AbortSignal.timeout(2000),
      }).then(r => {
        if (!r.ok) return;
        backendOnline = true;
        clearInterval(reconnectTimer);
        reconnectTimer = null;
        if (unsyncedChanges) {
          emitSyncStatus('syncing');
          const snapshot = getUserDataSnapshot();
          ApiService.saveUserData(snapshot).then(() => {
            unsyncedChanges = false;
            emitSyncStatus('synced');
            console.log('Reconnect sync: local changes pushed to backend.');
          }).catch(err => {
            console.warn('Reconnect sync failed:', err);
            emitSyncStatus('offline');
          });
        } else {
          emitSyncStatus('synced');
        }
      }).catch(() => {});
    }, 10000);
  }

  async function loadFromBackend() {
    if (!window.ApiService || !ApiService.isAuthenticated()) return;
    try {
      emitSyncStatus('loading');
      const { data } = await ApiService.getUserData();
      backendOnline = true;
      if (data && typeof data === 'object' && Object.keys(data).length > 0) {
        Object.entries(data).forEach(([key, value]) => {
          localStorage.setItem(userPrefix + key, JSON.stringify(value));
        });
      }
      emitSyncStatus('synced');
    } catch (err) {
      backendOnline = false;
      console.warn('Could not load data from backend, using local cache:', err);
      emitSyncStatus('offline');
      startReconnectWatch();
    }
  }

  function getSyncState() {
    return { state: syncState, label: getSyncLabel(syncState) };
  }

  return { get, set, remove, clear, setUser, loadFromBackend, getSyncState };
})();
