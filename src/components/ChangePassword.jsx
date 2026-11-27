import React, { useState } from 'react';
import { KeyRound, ArrowLeft, AlertCircle, Check, Copy, Eye, EyeOff } from 'lucide-react';
import { authService } from '../services/authService';

export default function ChangePassword({ onBack, onComplete }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [newRecoveryKey, setNewRecoveryKey] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.changePassword(currentPassword, newPassword);
      setNewRecoveryKey(res.newRecoveryKey);
    } catch (err) {
      setError(err.message || 'Failed to change password.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyNewKey = () => {
    if (newRecoveryKey) {
      navigator.clipboard.writeText(newRecoveryKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (newRecoveryKey) {
    return (
      <div className="p-5 flex flex-col min-h-[560px] justify-between animate-fade-in">
        <div>
          <div className="w-12 h-12 rounded-2xl bg-natural-green/15 text-natural-green flex items-center justify-center mb-3">
            <Check className="w-6 h-6" />
          </div>

          <h2 className="text-xl font-bold text-forest-green tracking-tight">
            Password Changed!
          </h2>
          <p className="text-xs text-primary-text/70 mt-1 leading-relaxed">
            Your master password has been updated. A brand new Recovery Key was generated. Your old recovery key is now invalid.
          </p>

          <div className="mt-4 p-4 rounded-xl bg-white border border-soft-border shadow-card flex flex-col items-center">
            <span className="text-[10px] uppercase font-bold text-primary-text/50 tracking-wider">
              New Recovery Key
            </span>
            <div className="text-base font-mono font-bold text-forest-green tracking-widest select-all my-2 px-3 py-1.5 bg-bg-main rounded-lg border border-dashed border-natural-green/60">
              {newRecoveryKey}
            </div>

            <button
              onClick={handleCopyNewKey}
              className={`mt-2 px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                copied
                  ? 'bg-natural-green text-white'
                  : 'bg-bg-main hover:bg-soft-border/50 text-forest-green border border-soft-border'
              }`}
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied to Clipboard' : 'Copy New Key'}</span>
            </button>
          </div>
        </div>

        <div className="mt-6">
          <button
            onClick={onComplete}
            className="w-full h-12 bg-forest-green hover:bg-[#082920] active:scale-[0.99] text-white font-medium rounded-xl flex items-center justify-center gap-2 shadow-soft transition-all duration-200"
          >
            <span>Return to Dashboard</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-5 flex flex-col min-h-[560px] justify-between animate-fade-in">
      <div>
        <div className="flex items-center gap-2 mb-3">
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg text-primary-text/60 hover:text-primary-text hover:bg-soft-border/50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold text-forest-green uppercase tracking-wider">
            Security Settings
          </span>
        </div>

        <h2 className="text-xl font-bold text-forest-green tracking-tight">
          Change Master Password
        </h2>
        <p className="text-xs text-primary-text/70 mt-1 leading-relaxed">
          Verify your current password to set a new one.
        </p>

        {error && (
          <div className="mt-3.5 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-primary-text mb-1">
              Current Password
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              className="w-full h-11 px-3.5 rounded-xl border border-soft-border bg-white text-sm text-primary-text focus:outline-none focus:border-natural-green focus:ring-2 focus:ring-natural-green/20"
              autoFocus
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-primary-text mb-1">
              New Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full h-11 px-3.5 pr-10 rounded-xl border border-soft-border bg-white text-sm text-primary-text focus:outline-none focus:border-natural-green focus:ring-2 focus:ring-natural-green/20"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-primary-text/40 hover:text-primary-text"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-primary-text mb-1">
              Confirm New Password
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="w-full h-11 px-3.5 rounded-xl border border-soft-border bg-white text-sm text-primary-text focus:outline-none focus:border-natural-green focus:ring-2 focus:ring-natural-green/20"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 bg-forest-green hover:bg-[#082920] active:scale-[0.99] disabled:opacity-50 text-white font-medium rounded-xl flex items-center justify-center gap-2 shadow-soft transition-all duration-200 mt-2"
          >
            <KeyRound className="w-4 h-4" />
            <span>{loading ? 'Verifying...' : 'Update Password'}</span>
          </button>
        </form>
      </div>

      <div className="pt-4 border-t border-soft-border text-center">
        <button
          onClick={onBack}
          className="text-xs text-primary-text/60 hover:text-primary-text font-medium"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
