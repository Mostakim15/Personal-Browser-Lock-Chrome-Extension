import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, ShieldAlert, KeyRound, Lock, AlertCircle, Sparkles, Check } from 'lucide-react';
import { authService } from '../services/authService';

export default function EmergencyReset({ onBack, onSuccess }) {
  const [mode, setMode] = useState('CHOICE'); // 'CHOICE' | 'SPECIAL_KEY' | 'HOLD_BUTTON' | 'NEW_PASSWORD'
  const [specialKey, setSpecialKey] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Visual button hold tracking (5 seconds)
  const [holdProgress, setHoldProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const holdStartTimeRef = useRef(null);
  const holdIntervalRef = useRef(null);
  const HOLD_DURATION = 5000;

  useEffect(() => {
    return () => {
      if (holdIntervalRef.current) clearInterval(holdIntervalRef.current);
    };
  }, []);

  const startHold = () => {
    setError('');
    setIsHolding(true);
    holdStartTimeRef.current = Date.now();

    holdIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - holdStartTimeRef.current;
      const pct = Math.min(100, (elapsed / HOLD_DURATION) * 100);
      setHoldProgress(pct);

      if (elapsed >= HOLD_DURATION) {
        clearInterval(holdIntervalRef.current);
        holdIntervalRef.current = null;
        setIsHolding(false);
        setHoldProgress(100);
        setMode('NEW_PASSWORD');
      }
    }, 40);
  };

  const cancelHold = () => {
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    if (isHolding && holdProgress < 100) {
      setError('Button released early. Hold for full 5 seconds to reset.');
    }
    setIsHolding(false);
    setHoldProgress(0);
  };

  // Special key submit
  const handleSpecialKeyVerify = async (e) => {
    e.preventDefault();
    if (!specialKey.trim()) return;

    setError('');
    setLoading(true);
    try {
      const res = await authService.verifyRecoveryKey(specialKey);
      if (res.valid) {
        setMode('NEW_PASSWORD');
      } else {
        setError(res.error || 'Invalid Special Key.');
      }
    } catch (err) {
      setError(err.message || 'Verification error.');
    } finally {
      setLoading(false);
    }
  };

  // New password submit
  const handleSetNewPassword = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.executeEmergencyReset(newPassword);
      onSuccess(res.newRecoveryKey);
    } catch (err) {
      setError(err.message || 'Failed to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-5 flex flex-col min-h-[560px] justify-between animate-fade-in">
      <div>
        {/* Navigation */}
        <div className="flex items-center gap-2 mb-3">
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg text-primary-text/60 hover:text-primary-text hover:bg-soft-border/50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold text-red-700 uppercase tracking-wider">
            Emergency Access
          </span>
        </div>

        <h2 className="text-xl font-bold text-forest-green tracking-tight">
          Emergency Reset
        </h2>
        <p className="text-xs text-primary-text/70 mt-1 leading-relaxed">
          Recover your browser access by entering your Special Key or holding the emergency confirmation button.
        </p>

        {error && (
          <div className="mt-3.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. CHOICE VIEW */}
        {mode === 'CHOICE' && (
          <div className="mt-5 space-y-3">
            <button
              onClick={() => setMode('SPECIAL_KEY')}
              className="w-full p-4 rounded-xl bg-white hover:bg-bg-main border border-soft-border shadow-card text-left flex items-start gap-3 transition-colors group"
            >
              <div className="w-9 h-9 rounded-lg bg-natural-green/15 text-natural-green flex items-center justify-center shrink-0 mt-0.5">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-forest-green">Enter Special Key</p>
                <p className="text-[11px] text-primary-text/60 mt-0.5">
                  Type the 16-character Special Recovery Key saved during setup.
                </p>
              </div>
            </button>

            <button
              onClick={() => setMode('HOLD_BUTTON')}
              className="w-full p-4 rounded-xl bg-white hover:bg-bg-main border border-soft-border shadow-card text-left flex items-start gap-3 transition-colors group"
            >
              <div className="w-9 h-9 rounded-lg bg-red-100 text-red-600 flex items-center justify-center shrink-0 mt-0.5">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-red-700">Visual 5-Second Hold</p>
                <p className="text-[11px] text-primary-text/60 mt-0.5">
                  Hold an on-screen button for 5 continuous seconds to reset credentials.
                </p>
              </div>
            </button>
          </div>
        )}

        {/* 2. SPECIAL KEY INPUT VIEW */}
        {mode === 'SPECIAL_KEY' && (
          <form onSubmit={handleSpecialKeyVerify} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-primary-text mb-1.5">
                Enter Special Key
              </label>
              <input
                type="text"
                value={specialKey}
                onChange={(e) => setSpecialKey(e.target.value.toUpperCase())}
                placeholder="XXXX-XXXX-XXXX-XXXX"
                className="w-full h-12 px-3.5 rounded-xl border border-soft-border bg-white font-mono text-sm tracking-wider text-forest-green font-bold uppercase focus:outline-none focus:border-natural-green focus:ring-2 focus:ring-natural-green/20"
                autoFocus
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-forest-green hover:bg-[#082920] active:scale-[0.99] disabled:opacity-50 text-white font-medium rounded-xl flex items-center justify-center gap-2 shadow-soft transition-all duration-200"
            >
              <KeyRound className="w-4 h-4" />
              <span>{loading ? 'Verifying...' : 'Verify Special Key'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMode('CHOICE')}
              className="w-full text-center text-xs text-primary-text/60 hover:text-primary-text font-medium pt-1"
            >
              Back to Options
            </button>
          </form>
        )}

        {/* 3. VISUAL 5-SECOND HOLD BUTTON */}
        {mode === 'HOLD_BUTTON' && (
          <div className="mt-5 text-center flex flex-col items-center">
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-xs mb-5 text-left leading-relaxed">
              Press and hold the button below for <strong>5 continuous seconds</strong>. If you let go early, the reset will cancel.
            </div>

            {/* Circular / Large Hold Button */}
            <div className="relative w-full max-w-[260px] mx-auto select-none">
              <button
                type="button"
                onMouseDown={startHold}
                onMouseUp={cancelHold}
                onMouseLeave={cancelHold}
                onTouchStart={startHold}
                onTouchEnd={cancelHold}
                className={`w-full h-16 rounded-2xl font-bold text-sm shadow-premium flex flex-col items-center justify-center transition-all duration-150 relative overflow-hidden ${
                  isHolding
                    ? 'bg-red-700 text-white scale-[0.98]'
                    : 'bg-red-600 hover:bg-red-700 active:scale-95 text-white'
                }`}
              >
                {/* Visual Progress Fill */}
                <div
                  className="absolute left-0 top-0 bottom-0 bg-red-900/60 transition-all pointer-events-none"
                  style={{ width: `${holdProgress}%` }}
                />

                <span className="relative z-10 flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-golden-yellow" />
                  <span>{isHolding ? 'Keep Holding...' : 'Hold 5s to Reset'}</span>
                </span>
                <span className="relative z-10 text-[10px] text-white/80 font-normal mt-0.5">
                  {isHolding
                    ? `${((5000 - (holdProgress * 50)) / 1000).toFixed(1)}s remaining`
                    : 'Press & hold mouse button'}
                </span>
              </button>
            </div>

            {/* Progress Bar indicator */}
            <div className="w-full max-w-[260px] h-2 bg-soft-border rounded-full mt-3 overflow-hidden">
              <div
                className="h-full bg-golden-yellow transition-all"
                style={{ width: `${holdProgress}%` }}
              />
            </div>

            <button
              type="button"
              onClick={() => setMode('CHOICE')}
              className="mt-5 text-xs text-primary-text/60 hover:text-primary-text font-medium"
            >
              Back to Options
            </button>
          </div>
        )}

        {/* 4. NEW PASSWORD VIEW */}
        {mode === 'NEW_PASSWORD' && (
          <form onSubmit={handleSetNewPassword} className="mt-5 space-y-3.5">
            <div className="p-3 bg-natural-green/10 border border-natural-green/30 rounded-xl text-xs text-natural-green font-semibold flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>Emergency verified! Set a new master password.</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-primary-text mb-1">
                New Master Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full h-11 px-3.5 rounded-xl border border-soft-border bg-white text-sm text-primary-text focus:outline-none focus:border-natural-green focus:ring-2 focus:ring-natural-green/20"
                autoFocus
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-primary-text mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm password"
                className="w-full h-11 px-3.5 rounded-xl border border-soft-border bg-white text-sm text-primary-text focus:outline-none focus:border-natural-green focus:ring-2 focus:ring-natural-green/20"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-forest-green hover:bg-[#082920] active:scale-[0.99] disabled:opacity-50 text-white font-medium rounded-xl flex items-center justify-center gap-2 shadow-soft transition-all duration-200 mt-2"
            >
              <Lock className="w-4 h-4" />
              <span>{loading ? 'Setting...' : 'Set Password & Unlock'}</span>
            </button>
          </form>
        )}
      </div>

      <div className="pt-4 border-t border-soft-border text-center">
        <button
          onClick={onBack}
          className="text-xs text-primary-text/60 hover:text-primary-text font-medium"
        >
          Cancel and Return
        </button>
      </div>
    </div>
  );
}
