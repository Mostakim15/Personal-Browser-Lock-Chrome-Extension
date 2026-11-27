import React, { useState, useEffect } from 'react';
import {
  Lock,
  ShieldCheck,
  Settings as SettingsIcon,
  KeyRound,
  Clock,
  Globe,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { storageService } from '../services/storageService';

export default function Dashboard({
  onLockNow,
  onOpenSettings,
  onChangePassword,
  onOpenProtectedUrls,
  autoLockConfig,
  onToggleAutoLock,
}) {
  const [protectedCount, setProtectedCount] = useState(0);

  useEffect(() => {
    storageService.getProtectedUrls().then((urls) => {
      setProtectedCount(urls.length);
    });
  }, []);

  const handleManualLock = async () => {
    try {
      await onLockNow();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="p-5 flex flex-col min-h-[560px] justify-between animate-fade-in">
      <div>
        {/* Top Bar with Logo & Settings Button */}
        <div className="flex items-center justify-between pb-3 border-b border-soft-border">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-forest-green flex items-center justify-center shadow-card">
              <Lock className="w-4 h-4 text-golden-yellow" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-forest-green leading-none">
                Browser Lock
              </h1>
              <span className="text-[10px] text-primary-text/60 font-medium">
                Personal Edition
              </span>
            </div>
          </div>

          <button
            onClick={onOpenSettings}
            className="w-8 h-8 rounded-lg border border-soft-border bg-white hover:bg-bg-main flex items-center justify-center text-primary-text/70 hover:text-forest-green transition-colors"
            title="Settings & Privacy"
          >
            <SettingsIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Protection Status Banner */}
        <div className="mt-3.5 p-3 rounded-xl bg-white border border-soft-border shadow-card flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-2.5 h-2.5 rounded-full bg-natural-green animate-pulse" />
            <div>
              <p className="text-xs font-bold text-forest-green">Startup Lock: Active</p>
              <p className="text-[10.5px] text-primary-text/60">Locks automatically on browser launch</p>
            </div>
          </div>
          <span className="text-[10.5px] font-semibold text-natural-green bg-natural-green/10 px-2.5 py-0.5 rounded-full">
            Protected
          </span>
        </div>

        {/* Big Lock Now Action Button */}
        <div className="mt-3.5">
          <button
            onClick={handleManualLock}
            className="w-full h-15 py-3.5 bg-forest-green hover:bg-[#082920] active:scale-[0.98] text-white rounded-2xl flex items-center justify-center gap-3 shadow-premium transition-all duration-200 group"
          >
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Lock className="w-5 h-5 text-golden-yellow" />
            </div>
            <div className="text-left">
              <p className="text-base font-bold leading-tight">Lock Browser Now</p>
              <p className="text-[11px] text-white/70">Block all tabs immediately</p>
            </div>
          </button>
        </div>

        {/* Protected Websites Feature Card */}
        <div className="mt-3.5">
          <button
            onClick={onOpenProtectedUrls}
            className="w-full p-3 rounded-xl bg-white hover:bg-[#FAFBF8] border border-soft-border shadow-card text-left flex items-center justify-between transition-colors group"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-natural-green/15 flex items-center justify-center text-natural-green">
                <Globe className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-forest-green">Protected Websites</p>
                <p className="text-[10.5px] text-primary-text/60">
                  {protectedCount > 0 ? `${protectedCount} website(s) locked` : 'Add URLs to lock specific sites'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 text-natural-green">
              <span className="text-[11px] font-bold bg-natural-green/10 px-2 py-0.5 rounded-full">
                {protectedCount}
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-primary-text/40 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>
        </div>

        {/* Auto Lock Quick Toggle */}
        <div className="mt-3 p-3 rounded-xl bg-white border border-soft-border shadow-card">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-warm-brown" />
              <div>
                <p className="text-xs font-semibold text-primary-text">Auto Lock on Inactivity</p>
                <p className="text-[10.5px] text-primary-text/60">
                  {autoLockConfig.enabled
                    ? `After ${autoLockConfig.timeoutMinutes} min idle`
                    : 'Currently disabled'}
                </p>
              </div>
            </div>

            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={autoLockConfig.enabled}
                onChange={(e) => onToggleAutoLock(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-soft-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-natural-green"></div>
            </label>
          </div>
        </div>

        {/* Security Quick Actions */}
        <div className="mt-3">
          <button
            onClick={onChangePassword}
            className="w-full p-2.5 rounded-xl bg-white hover:bg-bg-main border border-soft-border text-left flex items-center justify-between text-xs font-medium text-primary-text transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <KeyRound className="w-4 h-4 text-forest-green" />
              <span>Change Master Password</span>
            </div>
            <span className="text-[10px] text-primary-text/40">Update</span>
          </button>
        </div>
      </div>

      {/* Footer Info */}
      <div className="pt-3 border-t border-soft-border text-center space-y-1">
        <p className="text-[10px] text-primary-text/50">
          Personal Offline Browser Lock • PBKDF2 Web Crypto
        </p>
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
