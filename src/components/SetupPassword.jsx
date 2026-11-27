import React, { useState } from 'react';
import { Lock, Eye, EyeOff, ShieldCheck, AlertCircle, ArrowLeft } from 'lucide-react';
import { securityService } from '../services/securityService';

export default function SetupPassword({ onComplete, onBack }) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const strength = securityService.evaluatePassword(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    setLoading(true);
    try {
      await onComplete(password);
    } catch (err) {
      setError(err.message || 'Failed to setup password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-5 flex flex-col min-h-[560px] justify-between animate-fade-in">
      <div>
        {/* Header */}
        <div className="flex items-center gap-2 mb-4">
          {onBack && (
            <button
              onClick={onBack}
              className="p-1.5 rounded-lg text-primary-text/60 hover:text-primary-text hover:bg-soft-border/50 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <span className="text-xs font-bold text-natural-green uppercase tracking-wider">
            Step 1 of 2
          </span>
        </div>

        <h2 className="text-xl font-bold text-forest-green tracking-tight">
          Create Master Password
        </h2>
        <p className="text-xs text-primary-text/70 mt-1 leading-relaxed">
          This password will be required every time you unlock your browsing session.
        </p>

        {error && (
          <div className="mt-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Master Password Input */}
          <div>
            <label className="block text-xs font-semibold text-primary-text mb-1">
              Master Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter a secure password"
                className="w-full h-11 px-3.5 pr-10 rounded-xl border border-soft-border bg-white text-sm text-primary-text placeholder:text-primary-text/40 focus:outline-none focus:border-natural-green focus:ring-2 focus:ring-natural-green/20 transition-all"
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

            {/* Strength Meter */}
            {password.length > 0 && (
              <div className="mt-2">
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="text-primary-text/60">Strength</span>
                  <span
                    className={`font-semibold ${
                      strength.score <= 1
                        ? 'text-red-600'
                        : strength.score === 2
                        ? 'text-warm-brown'
                        : 'text-natural-green'
                    }`}
                  >
                    {strength.label}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5 h-1.5 w-full">
                  {[1, 2, 3, 4].map((step) => (
                    <div
                      key={step}
                      className={`h-full rounded-full transition-colors ${
                        step <= strength.score
                          ? strength.score <= 1
                            ? 'bg-red-500'
                            : strength.score === 2
                            ? 'bg-warm-brown'
                            : 'bg-natural-green'
                          : 'bg-soft-border'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Confirm Password Input */}
          <div>
            <label className="block text-xs font-semibold text-primary-text mb-1">
              Confirm Password
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-type your password"
              className="w-full h-11 px-3.5 rounded-xl border border-soft-border bg-white text-sm text-primary-text placeholder:text-primary-text/40 focus:outline-none focus:border-natural-green focus:ring-2 focus:ring-natural-green/20 transition-all"
              required
            />
          </div>

          {/* Security Note */}
          <div className="p-3 rounded-xl bg-card-bg border border-soft-border text-primary-text/70 text-[11px] leading-relaxed flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-natural-green shrink-0 mt-0.5" />
            <span>
              Your password is encrypted offline using <strong>PBKDF2</strong> with 100,000 iterations. It is never transmitted anywhere.
            </span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 bg-forest-green hover:bg-[#082920] active:scale-[0.99] disabled:opacity-50 text-white font-medium rounded-xl flex items-center justify-center gap-2 shadow-soft transition-all duration-200 mt-2"
          >
            {loading ? 'Securing...' : 'Continue to Recovery Key'}
          </button>
        </form>
      </div>
    </div>
  );
}
