/**
 * Content Script: Lock Overlay
 * Injected on all supported HTTP and HTTPS tabs.
 * Renders an isolated, secure, beautiful Shadow DOM overlay when the browser is locked.
 */

(function () {
  // Prevent duplicate injection
  if (window.__BROWSER_LOCK_INJECTED__) return;
  window.__BROWSER_LOCK_INJECTED__ = true;

  let hostElement = null;
  let shadowRoot = null;
  let isLockedActive = false;
  let protectedDomainName = null;

  // Emergency shortcut tracking (CTRL + SHIFT + ALT + P)
  let shortcutHoldTimer = null;
  let shortcutProgressInterval = null;
  let holdStartTime = null;
  const HOLD_DURATION_MS = 5000;
  const activeKeys = new Set();

  // Current view inside lock overlay: 'UNLOCK' | 'FORGOT' | 'RESET' | 'NEW_KEY_MODAL'
  let currentView = 'UNLOCK';
  let tempRecoveryKey = '';
  let newlyGeneratedKey = '';

  // Theme colors matching specification
  const COLORS = {
    forestGreen: '#0C3B2E',
    naturalGreen: '#6D9773',
    warmBrown: '#BB8A52',
    goldenYellow: '#FFBA00',
    bgMain: '#F3F4EE',
    cardBg: '#FFFFFF',
    primaryText: '#26352D',
    softBorder: '#DDE5DA',
  };

  /**
   * Check initial lock state on script load
   */
  function checkInitialLockState() {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get(['auth_data', 'lock_state', 'protected_urls'], (res) => {
          if (!res || !res.auth_data || !res.auth_data.isConfigured) return;

          if (res.lock_state && res.lock_state.isLocked) {
            protectedDomainName = null;
            showLockOverlay();
            return;
          }

          // Check if current site is in protected_urls
          const list = res.protected_urls || [];
          if (list.length > 0) {
            const currentHost = window.location.hostname.toLowerCase().replace(/^www\./, '');
            const isProtected = list.some((d) => {
              const clean = d.toLowerCase().replace(/^www\./, '');
              return currentHost === clean || currentHost.endsWith('.' + clean);
            });
            if (isProtected) {
              protectedDomainName = currentHost;
              showLockOverlay();
            }
          }
        });
      }
    } catch (e) {
      console.warn('[Browser Lock] Context check failed:', e);
    }
  }

  /**
   * Listen for background messages
   */
  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((message) => {
      if (message.action === 'BROWSER_LOCKED') {
        protectedDomainName = null;
        showLockOverlay();
      } else if (message.action === 'PROTECTED_URL_LOCKED') {
        protectedDomainName = message.domain || window.location.hostname;
        showLockOverlay();
      } else if (message.action === 'BROWSER_UNLOCKED') {
        hideLockOverlay();
      }
    });
  }

  /**
   * Create and mount the Shadow DOM Lock Overlay
   */
  function showLockOverlay() {
    if (isLockedActive && hostElement) return;
    isLockedActive = true;
    currentView = 'UNLOCK';

    // Prevent background scrolling
    document.documentElement.style.setProperty('overflow', 'hidden', 'important');
    if (document.body) {
      document.body.style.setProperty('overflow', 'hidden', 'important');
    }

    if (!hostElement) {
      hostElement = document.createElement('div');
      hostElement.id = 'browser-lock-root-host';
      hostElement.style.cssText = `
        position: fixed !important;
        top: 0 !important;
        left: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        z-index: 2147483647 !important;
        pointer-events: auto !important;
        margin: 0 !important;
        padding: 0 !important;
        border: none !important;
      `;
      shadowRoot = hostElement.attachShadow({ mode: 'open' });
    }

    renderOverlayUI();

    if (!document.documentElement.contains(hostElement)) {
      document.documentElement.appendChild(hostElement);
    }

    // Attach emergency shortcut listeners
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);
  }

  /**
   * Hide and remove the Lock Overlay
   */
  function hideLockOverlay() {
    isLockedActive = false;
    cancelShortcutTimer();

    // Restore scrolling
    document.documentElement.style.removeProperty('overflow');
    if (document.body) {
      document.body.style.removeProperty('overflow');
    }

    if (hostElement && hostElement.parentNode) {
      hostElement.parentNode.removeChild(hostElement);
    }
    hostElement = null;
    shadowRoot = null;

    window.removeEventListener('keydown', handleKeyDown, true);
    window.removeEventListener('keyup', handleKeyUp, true);
  }

  /**
   * Handle Emergency Shortcut: CTRL + SHIFT + ALT + P held for 5 seconds
   */
  function handleKeyDown(e) {
    if (!isLockedActive) return;

    activeKeys.add(e.key.toLowerCase());

    const isCtrl = e.ctrlKey || activeKeys.has('control');
    const isShift = e.shiftKey || activeKeys.has('shift');
    const isAlt = e.altKey || activeKeys.has('alt');
    const isP = e.key.toLowerCase() === 'p' || activeKeys.has('p');

    if (isCtrl && isShift && isAlt && isP) {
      e.preventDefault();
      e.stopPropagation();

      if (!shortcutHoldTimer) {
        startShortcutCountdown();
      }
    }
  }

  function handleKeyUp(e) {
    activeKeys.delete(e.key.toLowerCase());
    if (shortcutHoldTimer) {
      cancelShortcutTimer('Keys released early — Emergency Reset aborted.');
    }
  }

  function startShortcutCountdown() {
    holdStartTime = Date.now();
    updateShortcutProgressBar(0);

    shortcutProgressInterval = setInterval(() => {
      const elapsed = Date.now() - holdStartTime;
      const progress = Math.min(100, (elapsed / HOLD_DURATION_MS) * 100);
      updateShortcutProgressBar(progress, elapsed);
    }, 50);

    shortcutHoldTimer = setTimeout(() => {
      clearInterval(shortcutProgressInterval);
      shortcutHoldTimer = null;
      shortcutProgressInterval = null;
      triggerEmergencyResetMode();
    }, HOLD_DURATION_MS);
  }

  function cancelShortcutTimer(reason = '') {
    if (shortcutHoldTimer) {
      clearTimeout(shortcutHoldTimer);
      shortcutHoldTimer = null;
    }
    if (shortcutProgressInterval) {
      clearInterval(shortcutProgressInterval);
      shortcutProgressInterval = null;
    }
    const bar = shadowRoot ? shadowRoot.querySelector('#shortcut-progress-container') : null;
    if (bar) {
      if (reason) {
        const text = shadowRoot.querySelector('#shortcut-status-text');
        if (text) text.innerText = reason;
        setTimeout(() => {
          if (bar && bar.parentNode) bar.style.display = 'none';
        }, 1200);
      } else {
        bar.style.display = 'none';
      }
    }
  }

  function updateShortcutProgressBar(percent, elapsed = 0) {
    if (!shadowRoot) return;
    const container = shadowRoot.querySelector('#shortcut-progress-container');
    const bar = shadowRoot.querySelector('#shortcut-progress-bar');
    const text = shadowRoot.querySelector('#shortcut-status-text');

    if (container && bar && text) {
      container.style.display = 'block';
      bar.style.width = `${percent}%`;
      const secondsLeft = Math.max(0, ((HOLD_DURATION_MS - elapsed) / 1000)).toFixed(1);
      text.innerText = `Emergency Shortcut: Hold for 5s... (${secondsLeft}s remaining)`;
    }
  }

  function triggerEmergencyResetMode() {
    currentView = 'EMERGENCY_RESET';
    renderOverlayUI();
  }

  /**
   * Main Overlay HTML & CSS Renderer
   */
  function renderOverlayUI() {
    if (!shadowRoot) return;

    shadowRoot.innerHTML = `
      <style>
        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
        }

        .overlay-bg {
          position: fixed;
          inset: 0;
          background-color: ${COLORS.forestGreen};
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          color: ${COLORS.primaryText};
          user-select: none;
          z-index: 2147483647;
          overflow-y: auto;
        }

        .card {
          background-color: ${COLORS.cardBg};
          width: 100%;
          max-width: 440px;
          border-radius: 20px;
          padding: 36px 32px;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.25), 0 1px 3px rgba(0,0,0,0.1);
          border: 1px solid ${COLORS.softBorder};
          animation: cardEntrance 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          position: relative;
        }

        @keyframes cardEntrance {
          from {
            opacity: 0;
            transform: scale(0.95) translateY(12px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }

        .icon-circle {
          width: 64px;
          height: 64px;
          border-radius: 50%;
          background: rgba(255, 186, 0, 0.15);
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 18px auto;
          color: ${COLORS.goldenYellow};
        }

        .title {
          font-size: 22px;
          font-weight: 700;
          color: ${COLORS.forestGreen};
          text-align: center;
          margin-bottom: 6px;
        }

        .subtitle {
          font-size: 13.5px;
          color: #556B5F;
          text-align: center;
          margin-bottom: 24px;
          line-height: 1.45;
        }

        .input-group {
          margin-bottom: 18px;
          position: relative;
        }

        .input-label {
          display: block;
          font-size: 12.5px;
          font-weight: 600;
          color: ${COLORS.primaryText};
          margin-bottom: 6px;
        }

        .text-input {
          width: 100%;
          height: 44px;
          padding: 0 14px;
          border-radius: 10px;
          border: 1.5px solid ${COLORS.softBorder};
          background: #FAFBF8;
          font-size: 14.5px;
          color: ${COLORS.primaryText};
          outline: none;
          transition: all 0.2s ease;
        }

        .text-input:focus {
          border-color: ${COLORS.naturalGreen};
          background: #FFFFFF;
          box-shadow: 0 0 0 3px rgba(109, 151, 115, 0.2);
        }

        .btn-primary {
          width: 100%;
          height: 44px;
          background: ${COLORS.naturalGreen};
          color: #FFFFFF;
          border: none;
          border-radius: 10px;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          transition: background 0.2s, transform 0.1s;
        }

        .btn-primary:hover {
          background: #5D8663;
        }

        .btn-primary:active {
          transform: scale(0.985);
        }

        .btn-secondary {
          width: 100%;
          height: 40px;
          background: transparent;
          color: #556B5F;
          border: 1px solid ${COLORS.softBorder};
          border-radius: 10px;
          font-size: 13.5px;
          font-weight: 600;
          cursor: pointer;
          margin-top: 10px;
          transition: all 0.2s;
        }

        .btn-secondary:hover {
          background: #F3F4EE;
          color: ${COLORS.primaryText};
        }

        .link-btn {
          background: none;
          border: none;
          color: ${COLORS.warmBrown};
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          margin-top: 16px;
          display: block;
          width: 100%;
          text-align: center;
          text-decoration: underline;
        }

        .link-btn:hover {
          color: #A37543;
        }

        .alert-error {
          background: #FDF2F2;
          color: #991B1B;
          border: 1px solid #FCA5A5;
          padding: 10px 14px;
          border-radius: 8px;
          font-size: 12.5px;
          margin-bottom: 16px;
          text-align: left;
          line-height: 1.4;
        }

        .alert-warning {
          background: #FEFCE8;
          color: #854D0E;
          border: 1px solid #FDE047;
          padding: 10px 14px;
          border-radius: 8px;
          font-size: 12.5px;
          margin-bottom: 16px;
          text-align: left;
          line-height: 1.4;
        }

        .recovery-key-box {
          background: #F3F4EE;
          border: 1.5px dashed ${COLORS.naturalGreen};
          border-radius: 10px;
          padding: 14px;
          text-align: center;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 17px;
          font-weight: 700;
          color: ${COLORS.forestGreen};
          letter-spacing: 2px;
          margin: 16px 0;
          user-select: all;
        }

        #shortcut-progress-container {
          display: none;
          position: fixed;
          bottom: 30px;
          left: 50%;
          transform: translateX(-50%);
          background: rgba(12, 59, 46, 0.95);
          color: #FFFFFF;
          padding: 14px 22px;
          border-radius: 30px;
          box-shadow: 0 10px 25px rgba(0,0,0,0.3);
          border: 1px solid ${COLORS.goldenYellow};
          text-align: center;
          z-index: 2147483647;
          min-width: 340px;
        }

        .progress-bar-bg {
          width: 100%;
          height: 6px;
          background: rgba(255, 255, 255, 0.2);
          border-radius: 3px;
          margin-top: 8px;
          overflow: hidden;
        }

        .progress-bar-fill {
          height: 100%;
          width: 0%;
          background: ${COLORS.goldenYellow};
          transition: width 0.05s linear;
        }
      </style>

      <div class="overlay-bg">
        <div class="card" id="card-content">
          ${renderCurrentCardContent()}
        </div>

        <div id="shortcut-progress-container">
          <div id="shortcut-status-text" style="font-size: 13px; font-weight: 600;">Emergency Shortcut Active</div>
          <div class="progress-bar-bg">
            <div id="shortcut-progress-bar" class="progress-bar-fill"></div>
          </div>
        </div>
      </div>
    `;

    bindCardEvents();
  }

  /**
   * Render internal form depending on state
   */
  function renderCurrentCardContent() {
    // 1. STANDARD UNLOCK VIEW
    if (currentView === 'UNLOCK') {
      const displayTitle = protectedDomainName ? 'Website Locked' : 'Browser Locked';
      const displaySubtitle = protectedDomainName
        ? `Access to <strong style="color: ${COLORS.forestGreen};">${protectedDomainName}</strong> is protected. Enter master password to unlock.`
        : 'Enter your master password to unlock and resume your browsing session.';

      return `
        <div class="icon-circle">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="${COLORS.goldenYellow}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
        </div>
        <h1 class="title">${displayTitle}</h1>
        <p class="subtitle">${displaySubtitle}</p>

        <div id="error-message"></div>

        <form id="unlock-form">
          <div class="input-group">
            <label class="input-label" for="unlock-pass">Master Password</label>
            <input type="password" id="unlock-pass" class="text-input" placeholder="••••••••" autofocus required />
          </div>

          <button type="submit" class="btn-primary" id="btn-unlock-submit">
            <span>Unlock Session</span>
          </button>
        </form>

        <button type="button" class="link-btn" id="btn-goto-forgot">
          Forgot Password? (Special Key)
        </button>
        <button type="button" class="link-btn" id="btn-goto-emergency" style="color: #DC2626; font-size: 11.5px; margin-top: 8px; text-decoration: none; opacity: 0.85;">
          Emergency Reset
        </button>

        <div style="text-align: center; margin-top: 20px; padding-top: 12px; border-top: 1px solid ${COLORS.softBorder}; font-size: 11px; color: #556B5F;">
          Developed by <a href="https://github.com/Mostakim15" target="_blank" rel="noopener noreferrer" style="color: ${COLORS.naturalGreen}; font-weight: 600; text-decoration: underline;">Abu Torab Mostakim</a>
        </div>
      `;
    }

    // 2. FORGOT PASSWORD / RECOVERY KEY INPUT VIEW
    if (currentView === 'FORGOT') {
      return `
        <div class="icon-circle" style="background: rgba(187, 138, 82, 0.15);">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="${COLORS.warmBrown}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"></path>
          </svg>
        </div>
        <h1 class="title">Reset with Special Key</h1>
        <p class="subtitle">Enter the 16-character Special Key (Recovery Key) generated during initial setup.</p>

        <div id="error-message"></div>

        <form id="recovery-verify-form">
          <div class="input-group">
            <label class="input-label" for="recovery-input">Enter Special Key</label>
            <input type="text" id="recovery-input" class="text-input" placeholder="e.g. A7K9-W3X2-M8P4-Q1Z9" autofocus required />
          </div>

          <button type="submit" class="btn-primary">
            <span>Verify Special Key</span>
          </button>
          <button type="button" class="btn-secondary" id="btn-back-to-unlock">
            Back to Password
          </button>
        </form>
      `;
    }

    // 3. NEW PASSWORD SETUP (AFTER VERIFIED RECOVERY KEY)
    if (currentView === 'RESET') {
      return `
        <div class="icon-circle">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="${COLORS.naturalGreen}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
          </svg>
        </div>
        <h1 class="title">Create New Password</h1>
        <p class="subtitle">Recovery verified! Set a new master password for your browser.</p>

        <div id="error-message"></div>

        <form id="new-password-form">
          <div class="input-group">
            <label class="input-label" for="new-pass">New Master Password</label>
            <input type="password" id="new-pass" class="text-input" placeholder="At least 6 characters" autofocus required />
          </div>

          <div class="input-group">
            <label class="input-label" for="confirm-pass">Confirm New Password</label>
            <input type="password" id="confirm-pass" class="text-input" placeholder="Repeat password" required />
          </div>

          <button type="submit" class="btn-primary">
            <span>Save & Unlock</span>
          </button>
        </form>
      `;
    }

    // 4. EMERGENCY RESET VIEW (TRIGGERED VIA CTRL+SHIFT+ALT+P 5s)
    if (currentView === 'EMERGENCY_RESET') {
      return `
        <div class="icon-circle" style="background: rgba(239, 68, 68, 0.15);">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#DC2626" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
        </div>
        <h1 class="title" style="color: #991B1B;">Emergency Password Reset</h1>
        <p class="subtitle">Emergency combination detected. Old password and key have been cleared. Enter a new password to proceed.</p>

        <div id="error-message"></div>

        <form id="emergency-password-form">
          <div class="input-group">
            <label class="input-label" for="emergency-pass">New Master Password</label>
            <input type="password" id="emergency-pass" class="text-input" placeholder="At least 6 characters" autofocus required />
          </div>

          <div class="input-group">
            <label class="input-label" for="emergency-confirm">Confirm New Password</label>
            <input type="password" id="emergency-confirm" class="text-input" placeholder="Repeat password" required />
          </div>

          <button type="submit" class="btn-primary" style="background: ${COLORS.forestGreen};">
            <span>Set New Password & Unlock</span>
          </button>
        </form>
      `;
    }

    // 5. NEW RECOVERY KEY DISPLAY MODAL
    if (currentView === 'NEW_KEY_MODAL') {
      return `
        <div class="icon-circle" style="background: rgba(109, 151, 115, 0.2);">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="${COLORS.naturalGreen}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
          </svg>
        </div>
        <h1 class="title">Your New Recovery Key</h1>
        <p class="subtitle">Save this new key in a secure place. Your old recovery key is now permanently invalidated.</p>

        <div class="recovery-key-box" id="new-key-display">${newlyGeneratedKey}</div>

        <div style="display: flex; gap: 10px; margin-top: 18px;">
          <button type="button" class="btn-secondary" id="btn-copy-new-key" style="margin-top:0; flex: 1;">
            Copy Key
          </button>
          <button type="button" class="btn-primary" id="btn-finish-unlock" style="flex: 1.5;">
            Continue Browsing
          </button>
        </div>
      `;
    }

    return '';
  }

  /**
   * Bind event handlers inside Shadow DOM
   */
  function bindCardEvents() {
    if (!shadowRoot) return;

    // View: UNLOCK
    const unlockForm = shadowRoot.querySelector('#unlock-form');
    if (unlockForm) {
      unlockForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = shadowRoot.querySelector('#unlock-pass');
        const pass = input ? input.value : '';
        if (!pass) return;

        chrome.runtime.sendMessage({ action: 'VERIFY_PASSWORD', password: pass }, (response) => {
          if (response && response.success) {
            if (protectedDomainName) {
              chrome.runtime.sendMessage({ action: 'UNLOCK_TAB_PROTECTED' }).catch(() => {});
            }
            hideLockOverlay();
          } else {
            showError(response ? response.error : 'Incorrect password.');
            if (input) {
              input.value = '';
              input.focus();
            }
          }
        });
      });
    }

    const gotoForgot = shadowRoot.querySelector('#btn-goto-forgot');
    if (gotoForgot) {
      gotoForgot.addEventListener('click', () => {
        currentView = 'FORGOT';
        renderOverlayUI();
      });
    }

    const gotoEmergency = shadowRoot.querySelector('#btn-goto-emergency');
    if (gotoEmergency) {
      gotoEmergency.addEventListener('click', () => {
        currentView = 'EMERGENCY_RESET';
        renderOverlayUI();
      });
    }

    // View: FORGOT
    const recoveryForm = shadowRoot.querySelector('#recovery-verify-form');
    if (recoveryForm) {
      recoveryForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = shadowRoot.querySelector('#recovery-input');
        const key = input ? input.value.trim() : '';
        if (!key) return;

        chrome.runtime.sendMessage({ action: 'VERIFY_RECOVERY_KEY', recoveryKey: key }, (response) => {
          if (response && response.valid) {
            tempRecoveryKey = key;
            currentView = 'RESET';
            renderOverlayUI();
          } else {
            showError(response ? response.error : 'Invalid recovery key.');
            if (response && response.emergencyMode) {
              // After 10 attempts
              setTimeout(() => {
                currentView = 'EMERGENCY_RESET';
                renderOverlayUI();
              }, 2000);
            }
          }
        });
      });
    }

    const backToUnlock = shadowRoot.querySelector('#btn-back-to-unlock');
    if (backToUnlock) {
      backToUnlock.addEventListener('click', () => {
        currentView = 'UNLOCK';
        renderOverlayUI();
      });
    }

    // View: RESET (from recovery key)
    const newPassForm = shadowRoot.querySelector('#new-password-form');
    if (newPassForm) {
      newPassForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const newPass = shadowRoot.querySelector('#new-pass').value;
        const confirmPass = shadowRoot.querySelector('#confirm-pass').value;

        if (newPass.length < 6) {
          showError('Password must be at least 6 characters long.');
          return;
        }
        if (newPass !== confirmPass) {
          showError('Passwords do not match.');
          return;
        }

        chrome.runtime.sendMessage(
          { action: 'RESET_PASSWORD_WITH_RECOVERY', recoveryKey: tempRecoveryKey, newPassword: newPass },
          (response) => {
            if (response && response.success) {
              newlyGeneratedKey = response.newRecoveryKey;
              currentView = 'NEW_KEY_MODAL';
              renderOverlayUI();
            } else {
              showError(response ? response.error : 'Failed to reset password.');
            }
          }
        );
      });
    }

    // View: EMERGENCY RESET
    const emergencyForm = shadowRoot.querySelector('#emergency-password-form');
    if (emergencyForm) {
      emergencyForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const newPass = shadowRoot.querySelector('#emergency-pass').value;
        const confirmPass = shadowRoot.querySelector('#emergency-confirm').value;

        if (newPass.length < 6) {
          showError('Password must be at least 6 characters long.');
          return;
        }
        if (newPass !== confirmPass) {
          showError('Passwords do not match.');
          return;
        }

        chrome.runtime.sendMessage(
          { action: 'EMERGENCY_RESET', newPassword: newPass },
          (response) => {
            if (response && response.success) {
              newlyGeneratedKey = response.newRecoveryKey;
              currentView = 'NEW_KEY_MODAL';
              renderOverlayUI();
            } else {
              showError(response ? response.error : 'Emergency reset failed.');
            }
          }
        );
      });
    }

    // View: NEW KEY MODAL
    const copyKeyBtn = shadowRoot.querySelector('#btn-copy-new-key');
    if (copyKeyBtn) {
      copyKeyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(newlyGeneratedKey).then(() => {
          copyKeyBtn.innerText = 'Copied!';
          setTimeout(() => {
            if (copyKeyBtn) copyKeyBtn.innerText = 'Copy Key';
          }, 2000);
        });
      });
    }

    const finishUnlockBtn = shadowRoot.querySelector('#btn-finish-unlock');
    if (finishUnlockBtn) {
      finishUnlockBtn.addEventListener('click', () => {
        hideLockOverlay();
      });
    }
  }

  function showError(msg) {
    if (!shadowRoot) return;
    const container = shadowRoot.querySelector('#error-message');
    if (container) {
      container.innerHTML = `<div class="alert-error">${msg}</div>`;
    }
  }

  // Initialize immediately on document start
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkInitialLockState);
  } else {
    checkInitialLockState();
  }
})();
