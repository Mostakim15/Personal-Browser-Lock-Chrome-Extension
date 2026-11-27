import React, { useState, useEffect } from 'react';
import { ArrowLeft, Clock, Shield, AlertTriangle, Key, Power, Globe } from 'lucide-react';
import { storageService } from '../services/storageService';

const TIMEOUT_OPTIONS = [
  { value: 1, label: '1 minute' },
  { value: 5, label: '5 minutes' },
  { value: 10, label: '10 minutes' },
  { value: 15, label: '15 minutes' },
  { value: 30, label: '30 minutes' },
];

export default function Settings({
  onBack,
  autoLockConfig,
  onSaveAutoLock,
  onChangePassword,
  onOpenProtectedUrls,
}) {
  const [enabled, setEnabled] = useState(autoLockConfig.enabled);
  const [timeout, setTimeout] = useState(autoLockConfig.timeoutMinutes || 5);
  const [startupLock, setStartupLock] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    storageService.getStartupLock().then((val) => {
      setStartupLock(val);
    });
  }, []);

  const handleTimeoutChange = (val) => {
    setTimeout(val);
    onSaveAutoLock({ enabled, timeoutMinutes: val });
    flashNotice();
  };

  const handleToggle = (checked) => {
    setEnabled(checked);
    onSaveAutoLock({ enabled: checked, timeoutMinutes: timeout });
    flashNotice();
  };

  const handleStartupLockToggle = async (checked) => {
    setStartupLock(checked);
    await storageService.setStartupLock(checked);
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.sendMessage({ action: 'UPDATE_STARTUP_LOCK', enabled: checked });
    }
    flashNotice();
  };

  const flashNotice = () => {
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1500);
  };

  return (
    <div className="p-5 flex flex-col min-h-[560px] justify-between animate-fade-in">
      <div>
        {/* Header */}
        <div className="flex items-center gap-2 mb-3">
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg text-primary-text/60 hover:text-primary-text hover:bg-soft-border/50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold text-forest-green uppercase tracking-wider">
            Settings & Security
          </span>
        </div>

        <h2 className="text-xl font-bold text-forest-green tracking-tight">
          Extension Preferences
        </h2>
        <p className="text-xs text-primary-text/70 mt-1 leading-relaxed">
          Configure idle timeout and review security recovery procedures.
        </p>

        {savedNotice && (
          <div className="mt-2.5 p-2 rounded-lg bg-natural-green/15 text-natural-green text-xs font-semibold text-center animate-fade-in">
            ✓ Settings saved automatically
          </div>
        )}

        {/* Startup Lock Toggle */}
        <div className="mt-4 p-4 rounded-xl bg-white border border-soft-border shadow-card">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Power className="w-4 h-4 text-forest-green" />
              <div>
                <p className="text-xs font-semibold text-primary-text">Lock on Browser Startup</p>
                <p className="text-[11px] text-primary-text/60">Always ask password when browser opens</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={startupLock}
                onChange={(e) => handleStartupLockToggle(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-soft-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-natural-green"></div>
            </label>
          </div>
        </div>

        {/* Auto Lock Configuration */}
        <div className="mt-3 p-4 rounded-xl bg-white border border-soft-border shadow-card space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-warm-brown" />
              <div>
                <p className="text-xs font-semibold text-primary-text">Auto Lock on Inactivity</p>
                <p className="text-[11px] text-primary-text/60">Locks browser after idle timeout</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => handleToggle(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-soft-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-natural-green"></div>
            </label>
          </div>

          {enabled && (
            <div className="pt-2 border-t border-soft-border">
              <label className="block text-[11px] font-semibold text-primary-text/70 mb-1.5">
                Idle Detection Timeout
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {TIMEOUT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleTimeoutChange(opt.value)}
                    className={`h-8 rounded-lg text-xs font-medium border transition-colors ${timeout === opt.value
                        ? 'bg-forest-green text-white border-forest-green'
                        : 'bg-bg-main hover:bg-soft-border/50 text-primary-text border-soft-border'
                      }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-primary-text/50 mt-1.5 leading-snug">
                Uses Chrome Idle API (minimum interval 15 seconds).
              </p>
            </div>
          )}
        </div>

        {/* Emergency Shortcut Info Box */}
        <div className="mt-4 p-4 rounded-xl bg-white border border-soft-border shadow-card space-y-2">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-forest-green" />
            <h3 className="text-xs font-bold text-forest-green">Emergency Reset Shortcut</h3>
          </div>
          <p className="text-[11px] text-primary-text/70 leading-relaxed">
            If you ever lose both password and Recovery Key, hold all four keys on the lock screen for <strong>5 seconds</strong>:
          </p>
          <div className="p-2 bg-bg-main rounded-lg border border-soft-border text-center font-mono font-bold text-xs text-forest-green tracking-wider">
            CTRL + SHIFT + ALT + P
          </div>
          <p className="text-[10px] text-primary-text/50 leading-relaxed">
            Releasing any key early will cancel the reset. After 5s, you will be prompted to set a new password.
          </p>
        </div>

        {/* Disclaimer / Functional Limitations */}
        <div className="mt-3.5 p-3 rounded-xl bg-amber-50/70 border border-amber-200/80 text-[10.5px] text-amber-900 leading-relaxed">
          <div className="flex items-center gap-1.5 font-bold mb-0.5">
            <AlertTriangle className="w-3.5 h-3.5 text-warm-brown shrink-0" />
            <span>Important Limitation</span>
          </div>
          This is a personal-use extension. It protects standard web pages (HTTP/HTTPS). It does not block Chrome internal settings (<code className="bg-amber-100 px-1 rounded">chrome://</code>), DevTools, or OS-level access.
        </div>
      </div>

      <div className="pt-4 border-t border-soft-border text-center space-y-2">
        <button
          onClick={onBack}
          className="w-full h-10 bg-forest-green text-white rounded-xl text-xs font-semibold hover:bg-[#082920] transition-colors"
        >
          Back to Dashboard
        </button>
        <p className="text-[10px] text-primary-text/60">
          Developed by{' '}
          <a
            href="https://github.com/Mostakim15"
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (typeof chrome !== 'undefined' && chrome.tabs) {
                e.preventDefault();
                chrome.tabs.create({ url: 'https://github.com/Mostakim15' });
              }
            }}
            className="font-semibold text-natural-green hover:text-forest-green hover:underline"
          >
            Abu Torab Mostakim
          </a>
        </p>
      </div>
    </div>
  );
}
