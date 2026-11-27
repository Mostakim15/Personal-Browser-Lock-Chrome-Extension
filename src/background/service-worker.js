/**
 * Background Service Worker
 * Manages extension state, idle monitoring, startup enforcement, tab synchronization,
 * and protected URLs blacklist.
 */

import { securityService } from '../services/securityService.js';

// Tabs unlocked specifically for protected URLs in this browsing session
const sessionUnlockedTabs = new Set();

// Broadcast an action to all open tabs
async function broadcastToAllTabs(message) {
  try {
    const tabs = await chrome.tabs.query({});
    for (const tab of tabs) {
      if (tab.id && tab.url && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
        chrome.tabs.sendMessage(tab.id, message).catch(() => {});
      }
    }
  } catch (err) {
    console.error('Error broadcasting to tabs:', err);
  }
}

// Close any open lock.html tabs after successful unlock
async function closeLockPages() {
  try {
    const lockUrl = chrome.runtime.getURL('lock.html');
    const tabs = await chrome.tabs.query({});
    for (const tab of tabs) {
      if (tab.url && tab.url.includes('lock.html')) {
        // If it's the only tab in the window, navigate to home search instead of closing window
        const windowTabs = tabs.filter(t => t.windowId === tab.windowId);
        if (windowTabs.length <= 1) {
          chrome.tabs.update(tab.id, { url: 'https://www.google.com' }).catch(() => {});
        } else {
          chrome.tabs.remove(tab.id).catch(() => {});
        }
      }
    }
  } catch (err) {
    console.error('Error closing lock pages:', err);
  }
}

// Update idle detection interval based on auto_lock settings
async function syncIdleDetection() {
  chrome.storage.local.get(['auto_lock'], (res) => {
    const autoLock = res.auto_lock;
    if (autoLock && autoLock.enabled && autoLock.timeoutMinutes) {
      // Chrome Idle API minimum interval is 15 seconds.
      const seconds = Math.max(15, autoLock.timeoutMinutes * 60);
      chrome.idle.setDetectionInterval(seconds);
    }
  });
}

// Function to enforce lock on a specific window
async function enforceLockOnWindow(windowId) {
  const lockUrl = chrome.runtime.getURL('lock.html');
  try {
    const tabs = await chrome.tabs.query({ windowId });
    let hasLockPage = false;
    if (tabs && tabs.length > 0) {
      for (const tab of tabs) {
        if (tab.url && tab.url.includes('lock.html')) {
          hasLockPage = true;
          continue;
        }
        if (!tab.url || tab.url.startsWith('chrome://newtab') || tab.url === 'about:blank') {
          chrome.tabs.update(tab.id, { url: lockUrl }).catch(() => {});
          hasLockPage = true;
        } else if (tab.url.startsWith('http://') || tab.url.startsWith('https://')) {
          chrome.tabs.sendMessage(tab.id, { action: 'BROWSER_LOCKED' }).catch(() => {});
        }
      }
    }
    if (!hasLockPage) {
      chrome.tabs.create({ windowId, url: lockUrl, active: true }).catch(() => {});
    }
  } catch (err) {
    console.error('Error enforcing lock on window:', err);
  }
}

// Check and enforce Startup Lock
async function enforceStartupLock() {
  chrome.storage.local.get(['auth_data', 'startup_lock'], async (res) => {
    const isConfigured = !!(res.auth_data && res.auth_data.isConfigured);
    const shouldStartupLock = res.startup_lock !== undefined ? res.startup_lock : true;

    if (isConfigured && shouldStartupLock) {
      const lockState = { isLocked: true, lockedAt: Date.now() };
      chrome.storage.local.set({ lock_state: lockState }, async () => {
        const lockUrl = chrome.runtime.getURL('lock.html');
        sessionUnlockedTabs.clear();

        const tabs = await chrome.tabs.query({});
        let hasLockPage = false;

        for (const tab of tabs) {
          if (tab.url && tab.url.includes('lock.html')) {
            hasLockPage = true;
            continue;
          }
          if (tab.url && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
            chrome.tabs.sendMessage(tab.id, { action: 'BROWSER_LOCKED' }).catch(() => {});
          } else if (tab.url && (tab.url.startsWith('chrome://newtab') || tab.url === 'about:blank')) {
            chrome.tabs.update(tab.id, { url: lockUrl }).catch(() => {});
            hasLockPage = true;
          }
        }

        if (!hasLockPage) {
          chrome.tabs.create({ url: lockUrl, active: true }).catch(() => {});
        }
      });
    }
  });
}

// Lifecycle: Installation
chrome.runtime.onInstalled.addListener(async () => {
  chrome.storage.local.get(['auth_data', 'lock_state', 'auto_lock', 'security_state', 'startup_lock', 'protected_urls'], (res) => {
    const updates = {};
    if (!res.lock_state) updates.lock_state = { isLocked: false, lockedAt: null };
    if (!res.auto_lock) updates.auto_lock = { enabled: false, timeoutMinutes: 5 };
    if (res.startup_lock === undefined) updates.startup_lock = true;
    if (!res.protected_urls) updates.protected_urls = [];
    if (!res.security_state) {
      updates.security_state = {
        failedRecoveryAttempts: 0,
        isEmergencyMode: false,
        lastAttemptAt: null,
      };
    }
    if (Object.keys(updates).length > 0) {
      chrome.storage.local.set(updates);
    }
  });
  syncIdleDetection();
});

// Lifecycle: Browser Startup - IMMEDIATELY locks browser and prompts for password
chrome.runtime.onStartup.addListener(() => {
  syncIdleDetection();
  enforceStartupLock();
});

// Windows Removed Listener:
// When the user closes the browser window, check remaining windows in this profile.
// If 0 normal windows remain, lock the session immediately so reopening requires password!
chrome.windows.onRemoved.addListener(async (closedWindowId) => {
  try {
    const remaining = await chrome.windows.getAll({ windowTypes: ['normal'] });
    if (remaining.length === 0) {
      chrome.storage.local.get(['auth_data', 'startup_lock'], (res) => {
        if (res.auth_data && res.auth_data.isConfigured && res.startup_lock !== false) {
          const lockState = { isLocked: true, lockedAt: Date.now() };
          chrome.storage.local.set({ lock_state: lockState });
          sessionUnlockedTabs.clear();
        }
      });
    }
  } catch (err) {
    console.error('Error on window removed listener:', err);
  }
});

// Windows Created Listener:
// When a normal window is opened, if it is the first window or lock is active, enforce password lock!
chrome.windows.onCreated.addListener(async (win) => {
  if (win.type !== 'normal') return;
  chrome.storage.local.get(['auth_data', 'lock_state', 'startup_lock'], async (res) => {
    if (!res.auth_data || !res.auth_data.isConfigured) return;

    const allWindows = await chrome.windows.getAll({ windowTypes: ['normal'] });
    const isFirstWindow = allWindows.length <= 1;
    const shouldLock = (res.lock_state && res.lock_state.isLocked) || (isFirstWindow && res.startup_lock !== false);

    if (shouldLock) {
      const lockState = { isLocked: true, lockedAt: Date.now() };
      chrome.storage.local.set({ lock_state: lockState }, () => {
        sessionUnlockedTabs.clear();
        enforceLockOnWindow(win.id);
      });
    }
  });
});

// Clean up sessionUnlockedTabs when a tab is closed
chrome.tabs.onRemoved.addListener((tabId) => {
  sessionUnlockedTabs.delete(tabId);
});

// Idle State Listener
chrome.idle.onStateChanged.addListener((idleState) => {
  if (idleState === 'idle' || idleState === 'locked') {
    chrome.storage.local.get(['auth_data', 'auto_lock', 'lock_state'], (res) => {
      if (
        res.auth_data &&
        res.auth_data.isConfigured &&
        res.auto_lock &&
        res.auto_lock.enabled &&
        (!res.lock_state || !res.lock_state.isLocked)
      ) {
        const lockState = { isLocked: true, lockedAt: Date.now() };
        chrome.storage.local.set({ lock_state: lockState }, () => {
          sessionUnlockedTabs.clear();
          broadcastToAllTabs({ action: 'BROWSER_LOCKED' });
        });
      }
    });
  }
});

// Tab creation listener - redirect newtab to lock.html if locked
chrome.tabs.onCreated.addListener((tab) => {
  chrome.storage.local.get(['auth_data', 'lock_state'], (res) => {
    if (res.auth_data && res.auth_data.isConfigured && res.lock_state && res.lock_state.isLocked) {
      const lockUrl = chrome.runtime.getURL('lock.html');
      if (!tab.url || tab.url.startsWith('chrome://newtab') || tab.url === 'about:blank') {
        chrome.tabs.update(tab.id, { url: lockUrl }).catch(() => {});
      }
    }
  });
});

// Tab update listener - lock tabs and check protected URLs
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'loading' && tab.url) {
    chrome.storage.local.get(['auth_data', 'lock_state', 'protected_urls'], (res) => {
      const isConfigured = !!(res.auth_data && res.auth_data.isConfigured);
      if (!isConfigured) return;

      const isGloballyLocked = !!(res.lock_state && res.lock_state.isLocked);
      const lockUrl = chrome.runtime.getURL('lock.html');

      // Global lock check
      if (isGloballyLocked) {
        if (tab.url.startsWith('chrome://newtab') || tab.url === 'about:blank') {
          chrome.tabs.update(tabId, { url: lockUrl }).catch(() => {});
        } else if (tab.url.startsWith('http://') || tab.url.startsWith('https://')) {
          chrome.tabs.sendMessage(tabId, { action: 'BROWSER_LOCKED' }).catch(() => {});
        }
        return;
      }

      // Protected URL / Website check
      const protectedList = res.protected_urls || [];
      if (protectedList.length > 0 && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
        try {
          const parsed = new URL(tab.url);
          const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '');
          const isProtected = protectedList.some((domain) => {
            const clean = domain.toLowerCase().replace(/^www\./, '');
            return hostname === clean || hostname.endsWith('.' + clean);
          });

          if (isProtected) {
            if (!sessionUnlockedTabs.has(tabId)) {
              chrome.tabs.sendMessage(tabId, { action: 'PROTECTED_URL_LOCKED', domain: hostname }).catch(() => {});
            }
          }
        } catch (e) {}
      }
    });
  }
});

// Runtime messages
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // 1. Get status
  if (message.action === 'GET_STATUS') {
    chrome.storage.local.get(['auth_data', 'lock_state', 'auto_lock', 'security_state', 'startup_lock', 'protected_urls'], (res) => {
      sendResponse({
        isConfigured: !!(res.auth_data && res.auth_data.isConfigured),
        isLocked: !!(res.lock_state && res.lock_state.isLocked),
        lockedAt: res.lock_state?.lockedAt || null,
        autoLock: res.auto_lock || { enabled: false, timeoutMinutes: 5 },
        startupLock: res.startup_lock !== undefined ? res.startup_lock : true,
        protectedUrls: res.protected_urls || [],
        securityState: res.security_state || { failedRecoveryAttempts: 0, isEmergencyMode: false },
      });
    });
    return true;
  }

  // 2. Lock Browser manually
  if (message.action === 'LOCK_BROWSER') {
    const lockState = { isLocked: true, lockedAt: Date.now() };
    chrome.storage.local.set({ lock_state: lockState }, () => {
      sessionUnlockedTabs.clear();
      broadcastToAllTabs({ action: 'BROWSER_LOCKED' });
      sendResponse({ success: true });
    });
    return true;
  }

  // 3. Unlock Browser
  if (message.action === 'UNLOCK_BROWSER') {
    const lockState = { isLocked: false, lockedAt: null };
    chrome.storage.local.set({ lock_state: lockState }, () => {
      broadcastToAllTabs({ action: 'BROWSER_UNLOCKED' });
      closeLockPages();
      sendResponse({ success: true });
    });
    return true;
  }

  // 4. Unlock specific tab for protected URL
  if (message.action === 'UNLOCK_TAB_PROTECTED') {
    if (sender && sender.tab && sender.tab.id) {
      sessionUnlockedTabs.add(sender.tab.id);
    }
    sendResponse({ success: true });
    return true;
  }

  // 5. Verify password & unlock
  if (message.action === 'VERIFY_PASSWORD') {
    chrome.storage.local.get(['auth_data'], async (res) => {
      const auth = res.auth_data;
      if (!auth || !auth.passwordHash || !auth.passwordSalt) {
        sendResponse({ success: false, error: 'Extension not configured.' });
        return;
      }

      const isValid = await securityService.verifyHash(message.password, auth.passwordHash, auth.passwordSalt);
      if (isValid) {
        const lockState = { isLocked: false, lockedAt: null };
        chrome.storage.local.set({ lock_state: lockState }, () => {
          if (sender && sender.tab && sender.tab.id) {
            sessionUnlockedTabs.add(sender.tab.id);
          }
          broadcastToAllTabs({ action: 'BROWSER_UNLOCKED' });
          closeLockPages();
          sendResponse({ success: true });
        });
      } else {
        sendResponse({ success: false, error: 'Incorrect master password.' });
      }
    });
    return true;
  }

  // 6. Verify recovery key
  if (message.action === 'VERIFY_RECOVERY_KEY') {
    chrome.storage.local.get(['auth_data', 'security_state'], async (res) => {
      const auth = res.auth_data;
      const secState = res.security_state || { failedRecoveryAttempts: 0, isEmergencyMode: false };

      if (secState.isEmergencyMode || secState.failedRecoveryAttempts >= 10) {
        sendResponse({
          valid: false,
          emergencyMode: true,
          remainingAttempts: 0,
          error: 'Maximum attempts reached (10/10). Please use Emergency Reset.',
        });
        return;
      }

      const normalized = (message.recoveryKey || '').trim().toUpperCase();
      const isValid = await securityService.verifyHash(normalized, auth.recoveryHash, auth.recoverySalt);

      if (isValid) {
        chrome.storage.local.set({
          security_state: { failedRecoveryAttempts: 0, isEmergencyMode: false, lastAttemptAt: Date.now() },
        });
        sendResponse({ valid: true });
      } else {
        const newCount = (secState.failedRecoveryAttempts || 0) + 1;
        const isEmergency = newCount >= 10;
        chrome.storage.local.set({
          security_state: { failedRecoveryAttempts: newCount, isEmergencyMode: isEmergency, lastAttemptAt: Date.now() },
        });
        const remaining = Math.max(0, 10 - newCount);
        sendResponse({
          valid: false,
          emergencyMode: isEmergency,
          remainingAttempts: remaining,
          error: isEmergency
            ? '10 failed attempts reached. System is now in Emergency Reset mode.'
            : `Invalid Recovery Key. ${remaining} attempt(s) remaining.`,
        });
      }
    });
    return true;
  }

  // 7. Reset password with recovery key
  if (message.action === 'RESET_PASSWORD_WITH_RECOVERY') {
    chrome.storage.local.get(['auth_data', 'security_state'], async (res) => {
      const auth = res.auth_data;
      const secState = res.security_state || { failedRecoveryAttempts: 0, isEmergencyMode: false };

      if (secState.isEmergencyMode) {
        sendResponse({ success: false, error: 'System is in Emergency Reset mode.' });
        return;
      }

      const normalizedKey = (message.recoveryKey || '').trim().toUpperCase();
      const isValid = await securityService.verifyHash(normalizedKey, auth.recoveryHash, auth.recoverySalt);

      if (!isValid) {
        sendResponse({ success: false, error: 'Invalid recovery key.' });
        return;
      }

      const passResult = await securityService.hashWithSalt(message.newPassword);
      const newRecoveryKey = securityService.generateRecoveryKey();
      const recoveryResult = await securityService.hashWithSalt(newRecoveryKey.trim().toUpperCase());

      const newAuth = {
        isConfigured: true,
        passwordHash: passResult.hash,
        passwordSalt: passResult.salt,
        recoveryHash: recoveryResult.hash,
        recoverySalt: recoveryResult.salt,
        configuredAt: Date.now(),
      };

      chrome.storage.local.set(
        {
          auth_data: newAuth,
          lock_state: { isLocked: false, lockedAt: null },
          security_state: { failedRecoveryAttempts: 0, isEmergencyMode: false, lastAttemptAt: Date.now() },
        },
        () => {
          broadcastToAllTabs({ action: 'BROWSER_UNLOCKED' });
          closeLockPages();
          sendResponse({ success: true, newRecoveryKey });
        }
      );
    });
    return true;
  }

  // 8. Emergency Reset
  if (message.action === 'EMERGENCY_RESET') {
    (async () => {
      const passResult = await securityService.hashWithSalt(message.newPassword);
      const newRecoveryKey = securityService.generateRecoveryKey();
      const recoveryResult = await securityService.hashWithSalt(newRecoveryKey.trim().toUpperCase());

      const newAuth = {
        isConfigured: true,
        passwordHash: passResult.hash,
        passwordSalt: passResult.salt,
        recoveryHash: recoveryResult.hash,
        recoverySalt: recoveryResult.salt,
        configuredAt: Date.now(),
      };

      chrome.storage.local.set(
        {
          auth_data: newAuth,
          lock_state: { isLocked: false, lockedAt: null },
          security_state: { failedRecoveryAttempts: 0, isEmergencyMode: false, lastAttemptAt: Date.now() },
        },
        () => {
          broadcastToAllTabs({ action: 'BROWSER_UNLOCKED' });
          closeLockPages();
          sendResponse({ success: true, newRecoveryKey });
        }
      );
    })();
    return true;
  }

  // 9. Update settings
  if (message.action === 'UPDATE_AUTO_LOCK') {
    chrome.storage.local.set({ auto_lock: message.autoLock }, () => {
      syncIdleDetection();
      sendResponse({ success: true });
    });
    return true;
  }

  if (message.action === 'UPDATE_STARTUP_LOCK') {
    chrome.storage.local.set({ startup_lock: message.enabled }, () => {
      sendResponse({ success: true });
    });
    return true;
  }

  if (message.action === 'UPDATE_PROTECTED_URLS') {
    chrome.storage.local.set({ protected_urls: message.urls }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
});
