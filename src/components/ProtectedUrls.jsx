import React, { useState, useEffect } from 'react';
import { ArrowLeft, Globe, Plus, Trash2, Shield, ExternalLink, Check, AlertCircle } from 'lucide-react';
import { storageService } from '../services/storageService';

export default function ProtectedUrls({ onBack }) {
  const [urls, setUrls] = useState([]);
  const [newUrl, setNewUrl] = useState('');
  const [currentTabDomain, setCurrentTabDomain] = useState('');
  const [error, setError] = useState('');
  const [successNotice, setSuccessNotice] = useState('');

  useEffect(() => {
    loadUrls();
    detectCurrentTab();
  }, []);

  const loadUrls = async () => {
    const list = await storageService.getProtectedUrls();
    setUrls(list);
  };

  const detectCurrentTab = () => {
    if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.query) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs && tabs[0] && tabs[0].url) {
          try {
            const urlObj = new URL(tabs[0].url);
            if (urlObj.protocol.startsWith('http')) {
              const cleanHost = urlObj.hostname.replace(/^www\./, '');
              setCurrentTabDomain(cleanHost);
            }
          } catch (e) {}
        }
      });
    }
  };

  const handleAdd = async (urlToAdd) => {
    setError('');
    const target = (urlToAdd || newUrl).trim();
    if (!target) {
      setError('Please enter a website domain or URL.');
      return;
    }

    try {
      const updated = await storageService.addProtectedUrl(target);
      setUrls(updated);
      setNewUrl('');
      flashSuccess('Website protected successfully!');

      // Notify background
      if (typeof chrome !== 'undefined' && chrome.runtime) {
        chrome.runtime.sendMessage({ action: 'UPDATE_PROTECTED_URLS', urls: updated });
      }
    } catch (err) {
      setError('Failed to add website.');
    }
  };

  const handleRemove = async (domain) => {
    const updated = await storageService.removeProtectedUrl(domain);
    setUrls(updated);
    flashSuccess('Website removed from protection.');

    // Notify background
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.sendMessage({ action: 'UPDATE_PROTECTED_URLS', urls: updated });
    }
  };

  const flashSuccess = (msg) => {
    setSuccessNotice(msg);
    setTimeout(() => setSuccessNotice(''), 2000);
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
          <span className="text-xs font-bold text-natural-green uppercase tracking-wider">
            Website Security
          </span>
        </div>

        <h2 className="text-xl font-bold text-forest-green tracking-tight">
          Protected Websites
        </h2>
        <p className="text-xs text-primary-text/70 mt-1 leading-relaxed">
          Add specific websites. Opening any protected website will immediately demand your master password.
        </p>

        {/* Notices */}
        {error && (
          <div className="mt-3 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successNotice && (
          <div className="mt-3 p-2 rounded-xl bg-natural-green/15 text-natural-green text-xs font-semibold text-center animate-fade-in flex items-center justify-center gap-1.5">
            <Check className="w-3.5 h-3.5" />
            <span>{successNotice}</span>
          </div>
        )}

        {/* Add Website Input Box */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAdd();
          }}
          className="mt-4"
        >
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="e.g. facebook.com, youtube.com"
                className="w-full h-11 px-3.5 rounded-xl border border-soft-border bg-white text-xs text-primary-text placeholder:text-primary-text/40 focus:outline-none focus:border-natural-green focus:ring-2 focus:ring-natural-green/20"
              />
            </div>
            <button
              type="submit"
              className="h-11 px-3.5 bg-forest-green hover:bg-[#082920] active:scale-95 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all shadow-card shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </div>
        </form>

        {/* Quick Add Current Tab */}
        {currentTabDomain && !urls.includes(currentTabDomain) && (
          <div className="mt-2.5 p-2.5 rounded-xl bg-white border border-soft-border flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 overflow-hidden mr-2">
              <Globe className="w-3.5 h-3.5 text-natural-green shrink-0" />
              <span className="truncate text-primary-text/80 font-medium">
                Current: <strong>{currentTabDomain}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleAdd(currentTabDomain)}
              className="text-[11px] font-bold text-natural-green hover:text-forest-green bg-natural-green/10 hover:bg-natural-green/20 px-2.5 py-1 rounded-lg transition-colors shrink-0"
            >
              + Protect This Site
            </button>
          </div>
        )}

        {/* Protected Websites List */}
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-primary-text/60 uppercase tracking-wider">
              Protected List ({urls.length})
            </span>
          </div>

          {urls.length === 0 ? (
            <div className="p-6 rounded-xl bg-white border border-dashed border-soft-border text-center flex flex-col items-center">
              <Shield className="w-7 h-7 text-primary-text/30 mb-2" />
              <p className="text-xs font-semibold text-primary-text/70">No websites protected yet</p>
              <p className="text-[11px] text-primary-text/50 mt-0.5">
                Add websites above to require password access.
              </p>
            </div>
          ) : (
            <div className="max-h-[220px] overflow-y-auto space-y-1.5 pr-1">
              {urls.map((domain) => (
                <div
                  key={domain}
                  className="p-2.5 rounded-xl bg-white border border-soft-border shadow-card flex items-center justify-between hover:border-natural-green/40 transition-colors"
                >
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    <div className="w-6 h-6 rounded-lg bg-natural-green/10 flex items-center justify-center text-natural-green shrink-0">
                      <Globe className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-semibold text-forest-green truncate">
                      {domain}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemove(domain)}
                    className="p-1.5 rounded-lg text-primary-text/40 hover:text-red-600 hover:bg-red-50 transition-colors"
                    title="Remove Protection"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="pt-3 border-t border-soft-border text-center">
        <button
          onClick={onBack}
          className="w-full h-10 bg-forest-green text-white rounded-xl text-xs font-semibold hover:bg-[#082920] transition-colors"
        >
          Back to Dashboard
        </button>
      </div>
    </div>
  );
}
