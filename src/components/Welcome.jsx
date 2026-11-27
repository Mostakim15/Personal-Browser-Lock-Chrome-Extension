import React from 'react';
import { ShieldCheck, Lock, KeyRound, Sparkles, ArrowRight } from 'lucide-react';

export default function Welcome({ onGetStarted }) {
  return (
    <div className="flex flex-col items-center text-center p-6 min-h-[560px] justify-between animate-fade-in">
      <div className="flex flex-col items-center mt-4">
        {/* Logo Badge */}
        <div className="w-16 h-16 rounded-2xl bg-forest-green flex items-center justify-center shadow-premium mb-5 relative group">
          <Lock className="w-8 h-8 text-golden-yellow transition-transform duration-300 group-hover:scale-110" />
          <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-natural-green border-2 border-white flex items-center justify-center">
            <ShieldCheck className="w-3.5 h-3.5 text-white" />
          </div>
        </div>

        <span className="text-xs font-semibold tracking-wider uppercase text-warm-brown bg-warm-brown/10 px-3 py-1 rounded-full mb-2">
          Personal Edition
        </span>

        <h1 className="text-2xl font-bold text-forest-green tracking-tight">
          Personal Browser Lock
        </h1>
        <p className="text-sm text-primary-text/70 mt-2 max-w-[290px] leading-relaxed">
          Protect your active browsing sessions with a private master password and offline-first encryption.
        </p>

        {/* Feature Highlights */}
        <div className="w-full mt-6 space-y-2.5 text-left">
          <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-soft-border shadow-card">
            <div className="w-8 h-8 rounded-lg bg-natural-green/10 flex items-center justify-center text-natural-green shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-primary-text">100% Offline & Private</p>
              <p className="text-[11px] text-primary-text/60">No servers, no tracking, PBKDF2 Web Crypto</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-soft-border shadow-card">
            <div className="w-8 h-8 rounded-lg bg-golden-yellow/15 flex items-center justify-center text-warm-brown shrink-0">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-primary-text">Safe Recovery Key</p>
              <p className="text-[11px] text-primary-text/60">Guaranteed local recovery if you forget password</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-soft-border shadow-card">
            <div className="w-8 h-8 rounded-lg bg-forest-green/10 flex items-center justify-center text-forest-green shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-primary-text">Auto Lock & Shortcut</p>
              <p className="text-[11px] text-primary-text/60">Locks automatically when idle or away</p>
            </div>
          </div>
        </div>
      </div>

      <div className="w-full mt-6 space-y-2">
        <button
          onClick={onGetStarted}
          className="w-full h-12 bg-forest-green hover:bg-[#082920] active:scale-[0.99] text-white font-medium rounded-xl flex items-center justify-center gap-2 shadow-soft transition-all duration-200"
        >
          <span>Get Started</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <p className="text-[10px] text-center text-primary-text/60 pt-1">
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
