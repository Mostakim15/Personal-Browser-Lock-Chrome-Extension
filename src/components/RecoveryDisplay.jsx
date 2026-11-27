import React, { useState } from 'react';
import { KeyRound, Copy, Check, AlertTriangle, ArrowRight } from 'lucide-react';

export default function RecoveryDisplay({ recoveryKey, onConfirm }) {
  const [copied, setCopied] = useState(false);
  const [hasSaved, setHasSaved] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(recoveryKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="p-5 flex flex-col min-h-[560px] justify-between animate-fade-in">
      <div>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs font-bold text-natural-green uppercase tracking-wider">
            Step 2 of 2
          </span>
        </div>

        <h2 className="text-xl font-bold text-forest-green tracking-tight">
          Save Your Special Key
        </h2>
        <p className="text-xs text-primary-text/70 mt-1 leading-relaxed">
          If you forget your master password, this 16-character <strong>Special Key</strong> is the official way to regain access.
        </p>

        {/* Warning banner */}
        <div className="mt-3.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-warm-brown shrink-0 mt-0.5" />
          <span className="leading-snug">
            This Special Key is shown only once. We do not store it in plain text and cannot recover it for you.
          </span>
        </div>

        {/* Recovery Key Display Box */}
        <div className="mt-4 p-4 rounded-xl bg-white border border-soft-border shadow-card flex flex-col items-center">
          <span className="text-[11px] font-semibold text-primary-text/50 uppercase tracking-widest mb-1">
            Special Emergency Key
          </span>
          <div className="text-lg font-mono font-bold text-forest-green tracking-widest select-all my-2 px-3 py-1.5 bg-bg-main rounded-lg border border-dashed border-natural-green/60">
            {recoveryKey}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className={`mt-2 px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all duration-200 ${
              copied
                ? 'bg-natural-green text-white shadow-soft'
                : 'bg-bg-main hover:bg-soft-border/50 text-forest-green border border-soft-border'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Copied to Clipboard!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Special Key</span>
              </>
            )}
          </button>
        </div>

        {/* Confirmation Checkbox */}
        <label className="mt-5 flex items-start gap-2.5 p-3 rounded-xl bg-white border border-soft-border cursor-pointer select-none">
          <input
            type="checkbox"
            checked={hasSaved}
            onChange={(e) => setHasSaved(e.target.checked)}
            className="mt-0.5 rounded border-soft-border text-natural-green focus:ring-natural-green h-4 w-4"
          />
          <span className="text-xs text-primary-text/80 leading-snug">
            I have securely copied and saved my Special Key in a safe location.
          </span>
        </label>
      </div>

      <div className="mt-6">
        <button
          onClick={onConfirm}
          disabled={!hasSaved}
          className="w-full h-12 bg-forest-green hover:bg-[#082920] active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium rounded-xl flex items-center justify-center gap-2 shadow-soft transition-all duration-200"
        >
          <span>Complete Setup</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
