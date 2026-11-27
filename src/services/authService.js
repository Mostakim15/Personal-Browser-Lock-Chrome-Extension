/**
 * Auth Service
 * Business logic for master password, recovery key, lock/unlock states, and emergency reset.
 */

import { securityService } from './securityService.js';
import { storageService } from './storageService.js';

export const authService = {
  /**
   * Check if extension has been initialized with a password
   */
  async isInitialized() {
    const auth = await storageService.getAuthData();
    return !!(auth && auth.isConfigured && auth.passwordHash);
  },

  /**
   * First-time setup: creates master password and recovery key
   */
  async setupMasterPassword(password) {
    if (!password || password.length < 6) {
      throw new Error('Password must be at least 6 characters long.');
    }

    // Hash password with unique salt
    const passResult = await securityService.hashWithSalt(password);

    // Generate unique recovery key
    const recoveryKey = securityService.generateRecoveryKey();
    // Normalize recovery key (uppercase, without extra spaces)
    const normalizedKey = recoveryKey.trim().toUpperCase();
    const recoveryResult = await securityService.hashWithSalt(normalizedKey);

    const authData = {
      isConfigured: true,
      passwordHash: passResult.hash,
      passwordSalt: passResult.salt,
      recoveryHash: recoveryResult.hash,
      recoverySalt: recoveryResult.salt,
      configuredAt: Date.now(),
    };

    await storageService.setAuthData(authData);
    await storageService.setLockState({ isLocked: false, lockedAt: null });
    await storageService.setSecurityState({
      failedRecoveryAttempts: 0,
      isEmergencyMode: false,
      lastAttemptAt: null,
    });

    return {
      recoveryKey,
    };
  },

  /**
   * Validate password without unlocking
   */
  async verifyPassword(password) {
    const auth = await storageService.getAuthData();
    if (!auth || !auth.passwordHash || !auth.passwordSalt) {
      return false;
    }
    return await securityService.verifyHash(password, auth.passwordHash, auth.passwordSalt);
  },

  /**
   * Manual Lock: updates state and notifies background/tabs
   */
  async lockBrowser() {
    const state = { isLocked: true, lockedAt: Date.now() };
    await storageService.setLockState(state);

    // Notify background script
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
      try {
        chrome.runtime.sendMessage({ action: 'LOCK_BROWSER' });
      } catch (err) {
        // Ignore context error if popup closed
      }
    }
    return state;
  },

  /**
   * Password Unlock: verifies password and updates state
   */
  async unlockBrowser(password) {
    const isValid = await this.verifyPassword(password);
    if (!isValid) {
      return { success: false, error: 'Incorrect master password. Please try again.' };
    }

    const state = { isLocked: false, lockedAt: null };
    await storageService.setLockState(state);

    // Notify background script
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
      try {
        chrome.runtime.sendMessage({ action: 'UNLOCK_BROWSER' });
      } catch (err) {
        // Ignore context error
      }
    }

    return { success: true };
  },

  /**
   * Change Master Password
   */
  async changePassword(currentPassword, newPassword) {
    const isValid = await this.verifyPassword(currentPassword);
    if (!isValid) {
      throw new Error('Current password is incorrect.');
    }

    if (!newPassword || newPassword.length < 6) {
      throw new Error('New password must be at least 6 characters.');
    }

    // Hash new password
    const passResult = await securityService.hashWithSalt(newPassword);

    // Generate NEW recovery key and invalidate old one
    const newRecoveryKey = securityService.generateRecoveryKey();
    const normalizedKey = newRecoveryKey.trim().toUpperCase();
    const recoveryResult = await securityService.hashWithSalt(normalizedKey);

    const authData = {
      isConfigured: true,
      passwordHash: passResult.hash,
      passwordSalt: passResult.salt,
      recoveryHash: recoveryResult.hash,
      recoverySalt: recoveryResult.salt,
      configuredAt: Date.now(),
    };

    await storageService.setAuthData(authData);

    // Reset recovery attempts
    await storageService.setSecurityState({
      failedRecoveryAttempts: 0,
      isEmergencyMode: false,
      lastAttemptAt: null,
    });

    return {
      newRecoveryKey,
    };
  },

  /**
   * Verify recovery key with 10-attempt limit
   */
  async verifyRecoveryKey(recoveryKey) {
    const secState = await storageService.getSecurityState();

    if (secState.isEmergencyMode || secState.failedRecoveryAttempts >= 10) {
      return {
        valid: false,
        emergencyMode: true,
        remainingAttempts: 0,
        error: 'Maximum recovery attempts exceeded (10/10). Emergency Reset mode is required.',
      };
    }

    const auth = await storageService.getAuthData();
    if (!auth || !auth.recoveryHash || !auth.recoverySalt) {
      return { valid: false, error: 'No recovery key registered.' };
    }

    const normalizedInput = recoveryKey.trim().toUpperCase();
    const isValid = await securityService.verifyHash(
      normalizedInput,
      auth.recoveryHash,
      auth.recoverySalt
    );

    if (isValid) {
      // Reset failed count
      await storageService.setSecurityState({
        failedRecoveryAttempts: 0,
        isEmergencyMode: false,
        lastAttemptAt: Date.now(),
      });
      return { valid: true };
    } else {
      const newFailedCount = (secState.failedRecoveryAttempts || 0) + 1;
      const isEmergencyNow = newFailedCount >= 10;
      await storageService.setSecurityState({
        failedRecoveryAttempts: newFailedCount,
        isEmergencyMode: isEmergencyNow,
        lastAttemptAt: Date.now(),
      });

      const remaining = Math.max(0, 10 - newFailedCount);
      return {
        valid: false,
        emergencyMode: isEmergencyNow,
        remainingAttempts: remaining,
        error: isEmergencyNow
          ? '10 failed attempts reached. System is now in Emergency Reset mode.'
          : `Invalid Recovery Key. ${remaining} attempt(s) remaining.`,
      };
    }
  },

  /**
   * Reset Password with valid Recovery Key
   */
  async resetPasswordWithRecovery(recoveryKey, newPassword) {
    const verifyResult = await this.verifyRecoveryKey(recoveryKey);
    if (!verifyResult.valid) {
      throw new Error(verifyResult.error || 'Invalid recovery key.');
    }

    if (!newPassword || newPassword.length < 6) {
      throw new Error('New password must be at least 6 characters.');
    }

    // Set new password
    const passResult = await securityService.hashWithSalt(newPassword);

    // Generate new recovery key
    const newRecoveryKey = securityService.generateRecoveryKey();
    const normalizedKey = newRecoveryKey.trim().toUpperCase();
    const recoveryResult = await securityService.hashWithSalt(normalizedKey);

    const authData = {
      isConfigured: true,
      passwordHash: passResult.hash,
      passwordSalt: passResult.salt,
      recoveryHash: recoveryResult.hash,
      recoverySalt: recoveryResult.salt,
      configuredAt: Date.now(),
    };

    await storageService.setAuthData(authData);
    await storageService.setLockState({ isLocked: false, lockedAt: null });
    await storageService.setSecurityState({
      failedRecoveryAttempts: 0,
      isEmergencyMode: false,
      lastAttemptAt: Date.now(),
    });

    // Notify background script
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
      try {
        chrome.runtime.sendMessage({ action: 'UNLOCK_BROWSER' });
      } catch (err) {}
    }

    return {
      newRecoveryKey,
    };
  },

  /**
   * Emergency Reset: Triggers when CTRL+SHIFT+ALT+P held for 5 seconds or via 10-failed attempts
   */
  async executeEmergencyReset(newPassword) {
    if (!newPassword || newPassword.length < 6) {
      throw new Error('New password must be at least 6 characters.');
    }

    // Generate new hashes
    const passResult = await securityService.hashWithSalt(newPassword);
    const newRecoveryKey = securityService.generateRecoveryKey();
    const normalizedKey = newRecoveryKey.trim().toUpperCase();
    const recoveryResult = await securityService.hashWithSalt(normalizedKey);

    const authData = {
      isConfigured: true,
      passwordHash: passResult.hash,
      passwordSalt: passResult.salt,
      recoveryHash: recoveryResult.hash,
      recoverySalt: recoveryResult.salt,
      configuredAt: Date.now(),
    };

    await storageService.setAuthData(authData);
    await storageService.setLockState({ isLocked: false, lockedAt: null });
    await storageService.setSecurityState({
      failedRecoveryAttempts: 0,
      isEmergencyMode: false,
      lastAttemptAt: Date.now(),
    });

    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
      try {
        chrome.runtime.sendMessage({ action: 'UNLOCK_BROWSER' });
      } catch (err) {}
    }

    return {
      newRecoveryKey,
    };
  },
};
