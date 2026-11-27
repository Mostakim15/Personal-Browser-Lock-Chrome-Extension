/**
 * Storage Service
 * Manages persistent state in chrome.storage.local with browser dev fallback
 */

const isChromeStorageAvailable = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

// In-memory fallback for local development or non-extension testing
const memoryStore = {};

export const storageService = {
  async get(keys) {
    if (isChromeStorageAvailable) {
      return new Promise((resolve) => {
        chrome.storage.local.get(keys, (result) => {
          resolve(result || {});
        });
      });
    }

    if (Array.isArray(keys)) {
      const res = {};
      keys.forEach((k) => { res[k] = memoryStore[k]; });
      return res;
    } else if (typeof keys === 'string') {
      return { [keys]: memoryStore[keys] };
    } else if (keys && typeof keys === 'object') {
      const res = {};
      for (const k in keys) {
        res[k] = memoryStore[k] !== undefined ? memoryStore[k] : keys[k];
      }
      return res;
    }
    return { ...memoryStore };
  },

  async set(items) {
    if (isChromeStorageAvailable) {
      return new Promise((resolve) => {
        chrome.storage.local.set(items, () => {
          resolve();
        });
      });
    }

    Object.assign(memoryStore, items);
    return Promise.resolve();
  },

  async remove(keys) {
    if (isChromeStorageAvailable) {
      return new Promise((resolve) => {
        chrome.storage.local.remove(keys, () => {
          resolve();
        });
      });
    }

    if (Array.isArray(keys)) {
      keys.forEach((k) => delete memoryStore[k]);
    } else {
      delete memoryStore[keys];
    }
    return Promise.resolve();
  },

  // High-level accessors
  async getAuthData() {
    const data = await this.get('auth_data');
    return data.auth_data || {
      isConfigured: false,
      passwordHash: null,
      passwordSalt: null,
      recoveryHash: null,
      recoverySalt: null,
      configuredAt: null,
    };
  },

  async setAuthData(authData) {
    await this.set({ auth_data: authData });
  },

  async getLockState() {
    const data = await this.get('lock_state');
    return data.lock_state || {
      isLocked: false,
      lockedAt: null,
    };
  },

  async setLockState(lockState) {
    await this.set({ lock_state: lockState });
  },

  async getAutoLock() {
    const data = await this.get('auto_lock');
    return data.auto_lock || {
      enabled: false,
      timeoutMinutes: 5,
    };
  },

  async setAutoLock(autoLock) {
    await this.set({ auto_lock: autoLock });
  },

  async getSecurityState() {
    const data = await this.get('security_state');
    return data.security_state || {
      failedRecoveryAttempts: 0,
      isEmergencyMode: false,
      lastAttemptAt: null,
    };
  },

  async setSecurityState(secState) {
    await this.set({ security_state: secState });
  },

  async getStartupLock() {
    const data = await this.get('startup_lock');
    return data.startup_lock !== undefined ? data.startup_lock : true; // Default: true (always lock on startup)
  },

  async setStartupLock(enabled) {
    await this.set({ startup_lock: enabled });
  },

  async getProtectedUrls() {
    const data = await this.get('protected_urls');
    return Array.isArray(data.protected_urls) ? data.protected_urls : [];
  },

  async setProtectedUrls(urls) {
    await this.set({ protected_urls: urls });
  },

  async addProtectedUrl(rawUrl) {
    if (!rawUrl) return [];
    // Normalize url or domain
    let domain = rawUrl.trim().toLowerCase();
    domain = domain.replace(/^https?:\/\//i, '');
    domain = domain.replace(/^www\./i, '');
    domain = domain.split('/')[0].split('?')[0].split('#')[0]; // keep pure domain/host

    if (!domain) return [];
    const list = await this.getProtectedUrls();
    if (!list.includes(domain)) {
      list.push(domain);
      await this.setProtectedUrls(list);
    }
    return list;
  },

  async removeProtectedUrl(domain) {
    const list = await this.getProtectedUrls();
    const filtered = list.filter((item) => item !== domain);
    await this.setProtectedUrls(filtered);
    return filtered;
  },
};
