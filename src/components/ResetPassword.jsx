import React, { useState } from 'react';
import { Lock, Eye, EyeOff, ShieldCheck, AlertCircle, Check, Copy } from 'lucide-react';
import { authService } from '../services/authService';
import { securityService } from '../services/securityService';

export default function ResetPassword({ verifiedKey, onResetComplete }) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Once reset finishes, display new recovery key
  const [newRecoveryKey, setNewRecoveryKey] = useState(null);
  const [copied, setCopied] = useState(false);

  const strength = securityService.evaluatePassword(newPassword);

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.resetPasswordWithRecovery(verifiedKey, newPassword);
      setNewRecoveryKey(res.newRecoveryKey);
    } catch (err) {
      setError(err.message || 'Failed to reset password.');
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
            Password Reset Successful!
          </h2>
          <p className="text-xs text-primary-text/70 mt-1 leading-relaxed">
            Your old recovery key has been invalidated. Please securely copy your <strong>new Recovery Key</strong>:
          </p>

          <div className="mt-4 p-4 rounded-xl bg-white border border-soft-border shadow-card flex flex-col items-center">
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
            onClick={onResetComplete}
            className="w-full h-12 bg-forest-green hover:bg-[#082920] active:scale-[0.99] text-white font-medium rounded-xl flex items-center justify-center gap-2 shadow-soft transition-all duration-200"
          >
            <span>Finish & Open Dashboard</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-5 flex flex-col min-h-[560px] justify-between animate-fade-in">
      <div>
        <h2 className="text-xl font-bold text-forest-green tracking-tight">
          Set New Master Password
        </h2>
        <p className="text-xs text-primary-text/70 mt-1 leading-relaxed">
          Create a new password to secure your browser session.
        </p>

        {error && (
          <div className="mt-3.5 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleReset} className="mt-5 space-y-4">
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
                autoFocus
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

            {newPassword.length > 0 && (
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-primary-text/60">
                <span>Strength: {strength.label}</span>
                <span className="font-semibold text-natural-green">{strength.score}/4</span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-primary-text mb-1">
              Confirm New Password
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat new password"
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
            <span>{loading ? 'Updating...' : 'Save & Generate New Key'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
