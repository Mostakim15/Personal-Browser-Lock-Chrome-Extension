/**
 * Lock Page Script for lock.html
 * Dedicated full-screen extension page displayed when browser starts up
 * or when browsing restricted pages while locked.
 */

(function () {
  const cardContainer = document.getElementById('card-content');
  const shortcutContainer = document.getElementById('shortcut-progress-container');
  const shortcutBar = document.getElementById('shortcut-progress-bar');
  const shortcutText = document.getElementById('shortcut-status-text');

  let currentView = 'UNLOCK'; // 'UNLOCK' | 'FORGOT' | 'RESET' | 'EMERGENCY' | 'NEW_KEY'
  let tempRecoveryKey = '';
  let newlyGeneratedKey = '';

  // Shortcut tracking (CTRL + SHIFT + ALT + P held 5s)
  let shortcutHoldTimer = null;
  let shortcutProgressInterval = null;
  let holdStartTime = null;
  const HOLD_DURATION_MS = 5000;
  const activeKeys = new Set();

  function render() {
    if (!cardContainer) return;

    if (currentView === 'UNLOCK') {
      cardContainer.innerHTML = `
        <div class="icon-circle">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#FFBA00" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
        </div>
        <h1 class="title">Browser Locked</h1>
        <p class="subtitle">Please enter your master password to unlock and access your browser.</p>

        <div id="error-message"></div>

        <form id="unlock-form">
          <div class="input-group">
            <label class="input-label" for="unlock-pass">Master Password</label>
            <input type="password" id="unlock-pass" class="text-input" placeholder="••••••••" autofocus required />
          </div>

          <button type="submit" class="btn-primary" id="btn-submit-unlock">
            <span>Unlock Browser</span>
          </button>
        </form>

        <button type="button" class="link-btn" id="btn-goto-forgot">
          Forgot Password? (Special Key)
        </button>
        <button type="button" class="link-btn" id="btn-goto-emergency" style="color: #DC2626; font-size: 11.5px; margin-top: 8px; text-decoration: none; opacity: 0.85;">
          Emergency Reset
        </button>

        <div style="text-align: center; margin-top: 22px; padding-top: 14px; border-top: 1px solid #DDE5DA; font-size: 11px; color: #556B5F;">
          Developed by <a href="https://github.com/Mostakim15" target="_blank" rel="noopener noreferrer" style="color: #6D9773; font-weight: 600; text-decoration: underline;">Abu Torab Mostakim</a>
        </div>
      `;
    } else if (currentView === 'FORGOT') {
      cardContainer.innerHTML = `
        <div class="icon-circle" style="background: rgba(187, 138, 82, 0.15);">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#BB8A52" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"></path>
          </svg>
        </div>
        <h1 class="title">Reset with Special Key</h1>
        <p class="subtitle">Enter the 16-character Special Key (Recovery Key) saved during setup to reset your master password.</p>

        <div id="error-message"></div>

        <form id="recovery-form">
          <div class="input-group">
            <label class="input-label" for="recovery-input">Enter Special Key</label>
            <input type="text" id="recovery-input" class="text-input" placeholder="XXXX-XXXX-XXXX-XXXX" autofocus required />
          </div>

          <button type="submit" class="btn-primary">
            <span>Verify Special Key</span>
          </button>
          <button type="button" class="btn-secondary" id="btn-back-unlock">
            Back to Password
          </button>
        </form>
      `;
    } else if (currentView === 'RESET') {
      cardContainer.innerHTML = `
        <div class="icon-circle">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#6D9773" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
          </svg>
        </div>
        <h1 class="title">Set New Password</h1>
        <p class="subtitle">Recovery verified. Choose a new master password for this browser.</p>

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
    } else if (currentView === 'EMERGENCY') {
      cardContainer.innerHTML = `
        <div class="icon-circle" style="background: rgba(239, 68, 68, 0.15);">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#DC2626" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
        </div>
        <h1 class="title" style="color: #991B1B;">Emergency Password Reset</h1>
        <p class="subtitle">Emergency shortcut held for 5 seconds. Set a brand new master password to regain access.</p>

        <div id="error-message"></div>

        <form id="emergency-form">
          <div class="input-group">
            <label class="input-label" for="em-pass">New Master Password</label>
            <input type="password" id="em-pass" class="text-input" placeholder="At least 6 characters" autofocus required />
          </div>

          <div class="input-group">
            <label class="input-label" for="em-confirm">Confirm New Password</label>
            <input type="password" id="em-confirm" class="text-input" placeholder="Repeat password" required />
          </div>

          <button type="submit" class="btn-primary" style="background: #0C3B2E;">
            <span>Set New Password & Unlock</span>
          </button>
        </form>
      `;
    } else if (currentView === 'NEW_KEY') {
      cardContainer.innerHTML = `
        <div class="icon-circle" style="background: rgba(109, 151, 115, 0.2);">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#6D9773" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
          </svg>
        </div>
        <h1 class="title">New Recovery Key</h1>
        <p class="subtitle">Save this new key safely. Your old recovery key is now permanently invalidated.</p>

        <div class="recovery-key-box">${newlyGeneratedKey}</div>

        <div style="display: flex; gap: 10px; margin-top: 18px;">
          <button type="button" class="btn-secondary" id="btn-copy-key" style="margin-top:0; flex: 1;">
            Copy Key
          </button>
          <button type="button" class="btn-primary" id="btn-finish" style="flex: 1.5;">
            Start Browsing
          </button>
        </div>
      `;
    }

    bindEvents();
  }

  function bindEvents() {
    // Unlock form
    const unlockForm = document.getElementById('unlock-form');
    if (unlockForm) {
      unlockForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('unlock-pass');
        const pass = input ? input.value : '';
        if (!pass) return;

        chrome.runtime.sendMessage({ action: 'VERIFY_PASSWORD', password: pass }, (response) => {
          if (response && response.success) {
            handleUnlockSuccess();
          } else {
            showError(response ? response.error : 'Incorrect master password.');
            if (input) {
              input.value = '';
              input.focus();
            }
          }
        });
      });
    }

    const gotoForgot = document.getElementById('btn-goto-forgot');
    if (gotoForgot) {
      gotoForgot.addEventListener('click', () => {
        currentView = 'FORGOT';
        render();
      });
    }

    const gotoEmergency = document.getElementById('btn-goto-emergency');
    if (gotoEmergency) {
      gotoEmergency.addEventListener('click', () => {
        currentView = 'EMERGENCY';
        render();
      });
    }

    // Recovery verify form
    const recoveryForm = document.getElementById('recovery-form');
    if (recoveryForm) {
      recoveryForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('recovery-input');
        const key = input ? input.value.trim() : '';
        if (!key) return;

        chrome.runtime.sendMessage({ action: 'VERIFY_RECOVERY_KEY', recoveryKey: key }, (res) => {
          if (res && res.valid) {
            tempRecoveryKey = key;
            currentView = 'RESET';
            render();
          } else {
            showError(res ? res.error : 'Invalid recovery key.');
            if (res && res.emergencyMode) {
              setTimeout(() => {
                currentView = 'EMERGENCY';
                render();
              }, 2000);
            }
          }
        });
      });
    }

    const backUnlock = document.getElementById('btn-back-unlock');
    if (backUnlock) {
      backUnlock.addEventListener('click', () => {
        currentView = 'UNLOCK';
        render();
      });
    }

    // Reset password form
    const newPassForm = document.getElementById('new-password-form');
    if (newPassForm) {
      newPassForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const p1 = document.getElementById('new-pass').value;
        const p2 = document.getElementById('confirm-pass').value;

        if (p1.length < 6) {
          showError('Password must be at least 6 characters.');
          return;
        }
        if (p1 !== p2) {
          showError('Passwords do not match.');
          return;
        }

        chrome.runtime.sendMessage(
          { action: 'RESET_PASSWORD_WITH_RECOVERY', recoveryKey: tempRecoveryKey, newPassword: p1 },
          (res) => {
            if (res && res.success) {
              newlyGeneratedKey = res.newRecoveryKey;
              currentView = 'NEW_KEY';
              render();
            } else {
              showError(res ? res.error : 'Failed to reset password.');
            }
          }
        );
      });
    }

    // Emergency form
    const emForm = document.getElementById('emergency-form');
    if (emForm) {
      emForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const p1 = document.getElementById('em-pass').value;
        const p2 = document.getElementById('em-confirm').value;

        if (p1.length < 6) {
          showError('Password must be at least 6 characters.');
          return;
        }
        if (p1 !== p2) {
          showError('Passwords do not match.');
          return;
        }

        chrome.runtime.sendMessage({ action: 'EMERGENCY_RESET', newPassword: p1 }, (res) => {
          if (res && res.success) {
            newlyGeneratedKey = res.newRecoveryKey;
            currentView = 'NEW_KEY';
            render();
          } else {
            showError(res ? res.error : 'Emergency reset failed.');
          }
        });
      });
    }

    // New key modal
    const copyBtn = document.getElementById('btn-copy-key');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(newlyGeneratedKey).then(() => {
          copyBtn.innerText = 'Copied!';
          setTimeout(() => {
            if (copyBtn) copyBtn.innerText = 'Copy Key';
          }, 2000);
        });
      });
    }

    const finishBtn = document.getElementById('btn-finish');
    if (finishBtn) {
      finishBtn.addEventListener('click', () => {
        handleUnlockSuccess();
      });
    }
  }

  function showError(msg) {
    const el = document.getElementById('error-message');
    if (el) {
      el.innerHTML = `<div class="alert-error">${msg}</div>`;
    }
  }

  function handleUnlockSuccess() {
    // Check open tabs: if this lock tab is the only one in the window, navigate to a new page or open a tab
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      chrome.tabs.query({ currentWindow: true }, (tabs) => {
        if (tabs && tabs.length <= 1) {
          // If only 1 tab, navigate to standard homepage rather than closing whole window
          window.location.href = 'https://www.google.com';
        } else {
          window.close();
        }
      });
    } else {
      window.close();
    }
  }

  // Keyboard shortcut listener: CTRL + SHIFT + ALT + P (5 seconds)
  window.addEventListener('keydown', (e) => {
    activeKeys.add(e.key.toLowerCase());

    const isCtrl = e.ctrlKey || activeKeys.has('control');
    const isShift = e.shiftKey || activeKeys.has('shift');
    const isAlt = e.altKey || activeKeys.has('alt');
    const isP = e.key.toLowerCase() === 'p' || activeKeys.has('p');

    if (isCtrl && isShift && isAlt && isP) {
      e.preventDefault();
      if (!shortcutHoldTimer) {
        startShortcutTimer();
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    activeKeys.delete(e.key.toLowerCase());
    if (shortcutHoldTimer) {
      cancelShortcutTimer('Keys released early — Emergency Reset cancelled.');
    }
  });

  function startShortcutTimer() {
    holdStartTime = Date.now();
    updateProgress(0);

    shortcutProgressInterval = setInterval(() => {
      const elapsed = Date.now() - holdStartTime;
      const pct = Math.min(100, (elapsed / HOLD_DURATION_MS) * 100);
      updateProgress(pct, elapsed);
    }, 50);

    shortcutHoldTimer = setTimeout(() => {
      clearInterval(shortcutProgressInterval);
      shortcutHoldTimer = null;
      shortcutProgressInterval = null;
      currentView = 'EMERGENCY';
      render();
    }, HOLD_DURATION_MS);
  }

  function cancelShortcutTimer(msg) {
    if (shortcutHoldTimer) {
      clearTimeout(shortcutHoldTimer);
      shortcutHoldTimer = null;
    }
    if (shortcutProgressInterval) {
      clearInterval(shortcutProgressInterval);
      shortcutProgressInterval = null;
    }
    if (shortcutContainer && shortcutText) {
      shortcutText.innerText = msg;
      setTimeout(() => {
        if (shortcutContainer) shortcutContainer.style.display = 'none';
      }, 1200);
    }
  }

  function updateProgress(percent, elapsed = 0) {
    if (shortcutContainer && shortcutBar && shortcutText) {
      shortcutContainer.style.display = 'block';
      shortcutBar.style.width = `${percent}%`;
      const secLeft = Math.max(0, (HOLD_DURATION_MS - elapsed) / 1000).toFixed(1);
      shortcutText.innerText = `Emergency Shortcut: Hold for 5s... (${secLeft}s remaining)`;
    }
  }

  // Initial render
  render();
})();
