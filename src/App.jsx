import React, { useState, useEffect } from 'react';
import { storageService } from './services/storageService';
import { authService } from './services/authService';

import Welcome from './components/Welcome';
import SetupPassword from './components/SetupPassword';
import RecoveryDisplay from './components/RecoveryDisplay';
import Dashboard from './components/Dashboard';
import LockScreen from './components/LockScreen';
import ForgotPassword from './components/ForgotPassword';
import ResetPassword from './components/ResetPassword';
import ChangePassword from './components/ChangePassword';
import Settings from './components/Settings';
import ProtectedUrls from './components/ProtectedUrls';
import EmergencyReset from './components/EmergencyReset';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('LOADING');
  const [generatedRecoveryKey, setGeneratedRecoveryKey] = useState('');
  const [verifiedRecoveryKey, setVerifiedRecoveryKey] = useState('');
  const [autoLockConfig, setAutoLockConfig] = useState({ enabled: false, timeoutMinutes: 5 });

  // Initial load: check configuration and lock status
  useEffect(() => {
    async function init() {
      try {
        const [auth, lock, autoLock] = await Promise.all([
          storageService.getAuthData(),
          storageService.getLockState(),
          storageService.getAutoLock(),
        ]);

        setAutoLockConfig(autoLock);

        if (!auth || !auth.isConfigured || !auth.passwordHash) {
          setCurrentScreen('WELCOME');
        } else if (lock && lock.isLocked) {
          setCurrentScreen('LOCK_SCREEN');
        } else {
          setCurrentScreen('DASHBOARD');
        }
      } catch (err) {
        console.error('Failed to initialize app state:', err);
        setCurrentScreen('WELCOME');
      }
    }

    init();

    // Listen for real-time background lock/unlock updates
    const messageListener = (message) => {
      if (message.action === 'BROWSER_LOCKED') {
        setCurrentScreen('LOCK_SCREEN');
      } else if (message.action === 'BROWSER_UNLOCKED') {
        setCurrentScreen('DASHBOARD');
      }
    };

    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
      chrome.runtime.onMessage.addListener(messageListener);
    }

    return () => {
      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
        chrome.runtime.onMessage.removeListener(messageListener);
      }
    };
  }, []);

  // 1. Password Setup Handler
  const handleSetupComplete = async (password) => {
    const res = await authService.setupMasterPassword(password);
    setGeneratedRecoveryKey(res.recoveryKey);
    setCurrentScreen('RECOVERY_DISPLAY');
  };

  // 2. Recovery Display Confirmed
  const handleRecoveryConfirm = () => {
    setCurrentScreen('DASHBOARD');
  };

  // 3. Manual Lock Action
  const handleLockNow = async () => {
    await authService.lockBrowser();
    setCurrentScreen('LOCK_SCREEN');
  };

  // 4. Unlock Action
  const handleUnlock = async (password) => {
    const result = await authService.unlockBrowser(password);
    if (result.success) {
      setCurrentScreen('DASHBOARD');
    }
    return result;
  };

  // 5. Auto Lock update
  const handleSaveAutoLock = async (newConfig) => {
    setAutoLockConfig(newConfig);
    await storageService.setAutoLock(newConfig);
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
      chrome.runtime.sendMessage({ action: 'UPDATE_AUTO_LOCK', autoLock: newConfig });
    }
  };

  const handleToggleAutoLock = async (enabled) => {
    const updated = { ...autoLockConfig, enabled };
    await handleSaveAutoLock(updated);
  };

  // Render Screens
  if (currentScreen === 'LOADING') {
    return (
      <div className="w-[380px] h-[560px] flex items-center justify-center bg-bg-main text-primary-text">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-forest-green border-t-transparent animate-spin" />
          <p className="text-xs font-semibold text-primary-text/60">Loading secure environment...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-[380px] min-h-[560px] bg-bg-main text-primary-text relative overflow-hidden select-none font-sans">
      {currentScreen === 'WELCOME' && (
        <Welcome onGetStarted={() => setCurrentScreen('SETUP_PASSWORD')} />
      )}

      {currentScreen === 'SETUP_PASSWORD' && (
        <SetupPassword
          onBack={() => setCurrentScreen('WELCOME')}
          onComplete={handleSetupComplete}
        />
      )}

      {currentScreen === 'RECOVERY_DISPLAY' && (
        <RecoveryDisplay
          recoveryKey={generatedRecoveryKey}
          onConfirm={handleRecoveryConfirm}
        />
      )}

      {currentScreen === 'DASHBOARD' && (
        <Dashboard
          onLockNow={handleLockNow}
          onOpenSettings={() => setCurrentScreen('SETTINGS')}
          onChangePassword={() => setCurrentScreen('CHANGE_PASSWORD')}
          onOpenProtectedUrls={() => setCurrentScreen('PROTECTED_URLS')}
          autoLockConfig={autoLockConfig}
          onToggleAutoLock={handleToggleAutoLock}
        />
      )}

      {currentScreen === 'PROTECTED_URLS' && (
        <ProtectedUrls onBack={() => setCurrentScreen('DASHBOARD')} />
      )}

      {currentScreen === 'LOCK_SCREEN' && (
        <LockScreen
          onUnlock={handleUnlock}
          onForgotPassword={() => setCurrentScreen('FORGOT_PASSWORD')}
          onEmergencyReset={() => setCurrentScreen('EMERGENCY_RESET')}
        />
      )}

      {currentScreen === 'EMERGENCY_RESET' && (
        <EmergencyReset
          onBack={() => setCurrentScreen('LOCK_SCREEN')}
          onSuccess={(newKey) => {
            setGeneratedRecoveryKey(newKey);
            setCurrentScreen('RECOVERY_DISPLAY');
          }}
        />
      )}

      {currentScreen === 'FORGOT_PASSWORD' && (
        <ForgotPassword
          onSuccess={(key) => {
            setVerifiedRecoveryKey(key);
            setCurrentScreen('RESET_PASSWORD');
          }}
          onBack={() => setCurrentScreen('LOCK_SCREEN')}
          onEmergencyTrigger={() => setCurrentScreen('EMERGENCY_RESET')}
        />
      )}

      {currentScreen === 'RESET_PASSWORD' && (
        <ResetPassword
          verifiedKey={verifiedRecoveryKey}
          onResetComplete={() => setCurrentScreen('DASHBOARD')}
        />
      )}

      {currentScreen === 'CHANGE_PASSWORD' && (
        <ChangePassword
          onBack={() => setCurrentScreen('DASHBOARD')}
          onComplete={() => setCurrentScreen('DASHBOARD')}
        />
      )}

      {currentScreen === 'SETTINGS' && (
        <Settings
          onBack={() => setCurrentScreen('DASHBOARD')}
          autoLockConfig={autoLockConfig}
          onSaveAutoLock={handleSaveAutoLock}
          onChangePassword={() => setCurrentScreen('CHANGE_PASSWORD')}
        />
      )}
    </div>
  );
}
