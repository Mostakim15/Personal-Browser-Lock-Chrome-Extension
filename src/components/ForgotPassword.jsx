import React, { useState } from 'react';
import { KeyRound, ArrowLeft, AlertCircle, ShieldAlert } from 'lucide-react';
import { authService } from '../services/authService';

export default function ForgotPassword({ onSuccess, onBack, onEmergencyTrigger }) {
  const [recoveryKey, setRecoveryKey] = useState('');
  const [error, setError] = useState('');
  const [remainingAttempts, setRemainingAttempts] = useState(null);
  const [isEmergency, setIsEmergency] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!recoveryKey.trim()) return;

    setError('');
    setLoading(true);

    try {
      const res = await authService.verifyRecoveryKey(recoveryKey);
      if (res.valid) {
        onSuccess(recoveryKey.trim().toUpperCase());
      } else {
        setError(res.error || 'Invalid Recovery Key.');
        if (res.remainingAttempts !== undefined) {
          setRemainingAttempts(res.remainingAttempts);
        }
        if (res.emergencyMode) {
          setIsEmergency(true);
        }
      }
    } catch (err) {
      setError(err.message || 'Verification error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-5 flex flex-col min-h-[560px] justify-between animate-fade-in">
      <div>
        {/* Back navigation */}
        <div className="flex items-center gap-2 mb-3">
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg text-primary-text/60 hover:text-primary-text hover:bg-soft-border/50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold text-warm-brown uppercase tracking-wider">
            Password Recovery
          </span>
        </div>

        <h2 className="text-xl font-bold text-forest-green tracking-tight">
          Enter Special Key
        </h2>
        <p className="text-xs text-primary-text/70 mt-1 leading-relaxed">
          Enter the 16-character Special Key you saved during setup to reset your master password.
        </p>

        {/* Error / Attempt count notification */}
        {error && (
          <div className="mt-3.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500 mt-0.5" />
            <div className="leading-snug">
              <p className="font-semibold">{error}</p>
            </div>
          </div>
        )}

        {isEmergency ? (
          <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs">
            <div className="flex items-center gap-2 font-bold text-amber-800 mb-1">
              <ShieldAlert className="w-4 h-4" />
              <span>10 Failed Attempts Reached</span>
            </div>
            <p className="text-[11px] leading-relaxed mb-3">
              Special Key recovery attempts exceeded. Please proceed to Emergency Reset to restore access.
            </p>
            {onEmergencyTrigger && (
              <button
                type="button"
                onClick={onEmergencyTrigger}
                className="w-full h-10 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl text-xs transition-colors"
              >
                Open Emergency Reset
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={handleVerify} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-primary-text mb-1.5">
                Special Key
              </label>
              <input
                type="text"
                value={recoveryKey}
                onChange={(e) => setRecoveryKey(e.target.value.toUpperCase())}
                placeholder="XXXX-XXXX-XXXX-XXXX"
                className="w-full h-12 px-3.5 rounded-xl border border-soft-border bg-white font-mono text-sm tracking-wider text-forest-green font-bold placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-primary-text/40 focus:outline-none focus:border-natural-green focus:ring-2 focus:ring-natural-green/20 uppercase transition-all"
                autoFocus
                required
              />
            </div>

            <div className="p-3 rounded-xl bg-card-bg border border-soft-border text-primary-text/60 text-[11px] leading-relaxed">
              Attempts remaining:{' '}
              <span className="font-bold text-forest-green">
                {remainingAttempts !== null ? remainingAttempts : 10} of 10
              </span>
              . Exceeding 10 attempts will require Emergency Reset.
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-forest-green hover:bg-[#082920] active:scale-[0.99] disabled:opacity-50 text-white font-medium rounded-xl flex items-center justify-center gap-2 shadow-soft transition-all duration-200"
            >
              <KeyRound className="w-4 h-4" />
              <span>{loading ? 'Verifying...' : 'Verify Special Key'}</span>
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
