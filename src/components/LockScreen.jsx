import React, { useState } from 'react';
import { Lock, Eye, EyeOff, AlertCircle, KeyRound, ShieldAlert } from 'lucide-react';

export default function LockScreen({ onUnlock, onForgotPassword, onEmergencyReset }) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!password) return;

    setError('');
    setLoading(true);
    try {
      const result = await onUnlock(password);
      if (!result.success) {
        setError(result.error || 'Incorrect master password.');
      }
    } catch (err) {
      setError(err.message || 'An error occurred while unlocking.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 flex flex-col min-h-[560px] justify-between items-center text-center animate-fade-in bg-forest-green text-white">
      <div className="w-full flex flex-col items-center mt-6">
        {/* Locked Icon Badge */}
        <div className="w-20 h-20 rounded-3xl bg-white/10 border border-white/20 flex items-center justify-center shadow-premium mb-4 animate-pulse-glow">
          <Lock className="w-10 h-10 text-golden-yellow" />
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-white">
          Browser Locked
        </h1>
        <p className="text-xs text-white/70 mt-1.5 max-w-[260px] leading-relaxed">
          Your browsing session is protected. Enter your master password to unlock.
        </p>

        {error && (
          <div className="w-full mt-4 p-2.5 rounded-xl bg-red-900/40 border border-red-500/50 text-red-200 text-xs flex items-center gap-2 text-left">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="w-full mt-6 space-y-3">
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter Master Password"
              className="w-full h-12 px-4 pr-11 rounded-xl bg-white text-primary-text text-sm font-medium placeholder:text-primary-text/40 focus:outline-none focus:ring-2 focus:ring-golden-yellow transition-all"
              autoFocus
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-primary-text/50 hover:text-primary-text"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 bg-natural-green hover:bg-[#5D8663] active:scale-[0.99] disabled:opacity-50 text-white font-semibold rounded-xl flex items-center justify-center gap-2 shadow-soft transition-all duration-200"
          >
            <Lock className="w-4 h-4" />
            <span>{loading ? 'Verifying...' : 'Unlock Browser'}</span>
          </button>
        </form>

        {/* Visual Reset / Special Key Actions */}
        <div className="mt-6 flex flex-col items-center gap-2.5 w-full">
          <button
            type="button"
            onClick={onForgotPassword}
            className="text-xs text-golden-yellow/90 hover:text-golden-yellow underline font-medium flex items-center gap-1.5"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Forgot Password? (Special Key)</span>
          </button>

          <button
            type="button"
            onClick={onEmergencyReset}
            className="text-[11px] text-white/50 hover:text-red-300 transition-colors flex items-center gap-1"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Emergency Reset</span>
          </button>
        </div>
      </div>

      <div className="w-full pt-4 border-t border-white/10 text-center space-y-1">
        <p className="text-[10px] text-white/40">
          Personal Browser Lock • Secure Offline Encryption
        </p>
        <p className="text-[10px] text-white/60">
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
            className="font-medium text-golden-yellow/90 hover:text-golden-yellow hover:underline"
          >
            Abu Torab Mostakim
          </a>
        </p>
      </div>
    </div>
  );
}
