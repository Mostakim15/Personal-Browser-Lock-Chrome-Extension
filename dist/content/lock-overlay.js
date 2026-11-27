(function(){if(window.__BROWSER_LOCK_INJECTED__)return;window.__BROWSER_LOCK_INJECTED__=!0;let l=null,t=null,x=!1,p=null,m=null,h=null,R=null;const S=5e3,w=new Set;let s="UNLOCK",C="",k="";const r={forestGreen:"#0C3B2E",naturalGreen:"#6D9773",warmBrown:"#BB8A52",goldenYellow:"#FFBA00",cardBg:"#FFFFFF",primaryText:"#26352D",softBorder:"#DDE5DA"};function L(){try{typeof chrome<"u"&&chrome.storage&&chrome.storage.local&&chrome.storage.local.get(["auth_data","lock_state","protected_urls"],e=>{if(!e||!e.auth_data||!e.auth_data.isConfigured)return;if(e.lock_state&&e.lock_state.isLocked){p=null,E();return}const n=e.protected_urls||[];if(n.length>0){const a=window.location.hostname.toLowerCase().replace(/^www\./,"");n.some(u=>{const g=u.toLowerCase().replace(/^www\./,"");return a===g||a.endsWith("."+g)})&&(p=a,E())}})}catch(e){console.warn("[Browser Lock] Context check failed:",e)}}typeof chrome<"u"&&chrome.runtime&&chrome.runtime.onMessage&&chrome.runtime.onMessage.addListener(e=>{e.action==="BROWSER_LOCKED"?(p=null,E()):e.action==="PROTECTED_URL_LOCKED"?(p=e.domain||window.location.hostname,E()):e.action==="BROWSER_UNLOCKED"&&F()});function E(){x&&l||(x=!0,s="UNLOCK",document.documentElement.style.setProperty("overflow","hidden","important"),document.body&&document.body.style.setProperty("overflow","hidden","important"),l||(l=document.createElement("div"),l.id="browser-lock-root-host",l.style.cssText=`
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
      `,t=l.attachShadow({mode:"open"})),d(),document.documentElement.contains(l)||document.documentElement.appendChild(l),window.addEventListener("keydown",_,!0),window.addEventListener("keyup",T,!0))}function F(){x=!1,B(),document.documentElement.style.removeProperty("overflow"),document.body&&document.body.style.removeProperty("overflow"),l&&l.parentNode&&l.parentNode.removeChild(l),l=null,t=null,window.removeEventListener("keydown",_,!0),window.removeEventListener("keyup",T,!0)}function _(e){if(!x)return;w.add(e.key.toLowerCase());const n=e.ctrlKey||w.has("control"),a=e.shiftKey||w.has("shift"),f=e.altKey||w.has("alt"),u=e.key.toLowerCase()==="p"||w.has("p");n&&a&&f&&u&&(e.preventDefault(),e.stopPropagation(),m||O())}function T(e){w.delete(e.key.toLowerCase()),m&&B("Keys released early — Emergency Reset aborted.")}function O(){R=Date.now(),K(0),h=setInterval(()=>{const e=Date.now()-R,n=Math.min(100,e/S*100);K(n,e)},50),m=setTimeout(()=>{clearInterval(h),m=null,h=null,P()},S)}function B(e=""){m&&(clearTimeout(m),m=null),h&&(clearInterval(h),h=null);const n=t?t.querySelector("#shortcut-progress-container"):null;if(n)if(e){const a=t.querySelector("#shortcut-status-text");a&&(a.innerText=e),setTimeout(()=>{n&&n.parentNode&&(n.style.display="none")},1200)}else n.style.display="none"}function K(e,n=0){if(!t)return;const a=t.querySelector("#shortcut-progress-container"),f=t.querySelector("#shortcut-progress-bar"),u=t.querySelector("#shortcut-status-text");if(a&&f&&u){a.style.display="block",f.style.width=`${e}%`;const g=Math.max(0,(S-n)/1e3).toFixed(1);u.innerText=`Emergency Shortcut: Hold for 5s... (${g}s remaining)`}}function P(){s="EMERGENCY_RESET",d()}function d(){t&&(t.innerHTML=`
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
          background-color: ${r.forestGreen};
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          color: ${r.primaryText};
          user-select: none;
          z-index: 2147483647;
          overflow-y: auto;
        }

        .card {
          background-color: ${r.cardBg};
          width: 100%;
          max-width: 440px;
          border-radius: 20px;
          padding: 36px 32px;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.25), 0 1px 3px rgba(0,0,0,0.1);
          border: 1px solid ${r.softBorder};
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
          color: ${r.goldenYellow};
        }

        .title {
          font-size: 22px;
          font-weight: 700;
          color: ${r.forestGreen};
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
          color: ${r.primaryText};
          margin-bottom: 6px;
        }

        .text-input {
          width: 100%;
          height: 44px;
          padding: 0 14px;
          border-radius: 10px;
          border: 1.5px solid ${r.softBorder};
          background: #FAFBF8;
          font-size: 14.5px;
          color: ${r.primaryText};
          outline: none;
          transition: all 0.2s ease;
        }

        .text-input:focus {
          border-color: ${r.naturalGreen};
          background: #FFFFFF;
          box-shadow: 0 0 0 3px rgba(109, 151, 115, 0.2);
        }

        .btn-primary {
          width: 100%;
          height: 44px;
          background: ${r.naturalGreen};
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
          border: 1px solid ${r.softBorder};
          border-radius: 10px;
          font-size: 13.5px;
          font-weight: 600;
          cursor: pointer;
          margin-top: 10px;
          transition: all 0.2s;
        }

        .btn-secondary:hover {
          background: #F3F4EE;
          color: ${r.primaryText};
        }

        .link-btn {
          background: none;
          border: none;
          color: ${r.warmBrown};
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
          border: 1.5px dashed ${r.naturalGreen};
          border-radius: 10px;
          padding: 14px;
          text-align: center;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 17px;
          font-weight: 700;
          color: ${r.forestGreen};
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
          border: 1px solid ${r.goldenYellow};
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
          background: ${r.goldenYellow};
          transition: width 0.05s linear;
        }
      </style>

      <div class="overlay-bg">
        <div class="card" id="card-content">
          ${$()}
        </div>

        <div id="shortcut-progress-container">
          <div id="shortcut-status-text" style="font-size: 13px; font-weight: 600;">Emergency Shortcut Active</div>
          <div class="progress-bar-bg">
            <div id="shortcut-progress-bar" class="progress-bar-fill"></div>
          </div>
        </div>
      </div>
    `,N())}function $(){if(s==="UNLOCK"){const e=p?"Website Locked":"Browser Locked",n=p?`Access to <strong style="color: ${r.forestGreen};">${p}</strong> is protected. Enter master password to unlock.`:"Enter your master password to unlock and resume your browsing session.";return`
        <div class="icon-circle">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="${r.goldenYellow}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
        </div>
        <h1 class="title">${e}</h1>
        <p class="subtitle">${n}</p>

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

        <div style="text-align: center; margin-top: 20px; padding-top: 12px; border-top: 1px solid ${r.softBorder}; font-size: 11px; color: #556B5F;">
          Developed by <a href="https://github.com/Mostakim15" target="_blank" rel="noopener noreferrer" style="color: ${r.naturalGreen}; font-weight: 600; text-decoration: underline;">Abu Torab Mostakim</a>
        </div>
      `}return s==="FORGOT"?`
        <div class="icon-circle" style="background: rgba(187, 138, 82, 0.15);">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="${r.warmBrown}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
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
      `:s==="RESET"?`
        <div class="icon-circle">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="${r.naturalGreen}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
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
      `:s==="EMERGENCY_RESET"?`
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

          <button type="submit" class="btn-primary" style="background: ${r.forestGreen};">
            <span>Set New Password & Unlock</span>
          </button>
        </form>
      `:s==="NEW_KEY_MODAL"?`
        <div class="icon-circle" style="background: rgba(109, 151, 115, 0.2);">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="${r.naturalGreen}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
          </svg>
        </div>
        <h1 class="title">Your New Recovery Key</h1>
        <p class="subtitle">Save this new key in a secure place. Your old recovery key is now permanently invalidated.</p>

        <div class="recovery-key-box" id="new-key-display">${k}</div>

        <div style="display: flex; gap: 10px; margin-top: 18px;">
          <button type="button" class="btn-secondary" id="btn-copy-new-key" style="margin-top:0; flex: 1;">
            Copy Key
          </button>
          <button type="button" class="btn-primary" id="btn-finish-unlock" style="flex: 1.5;">
            Continue Browsing
          </button>
        </div>
      `:""}function N(){if(!t)return;const e=t.querySelector("#unlock-form");e&&e.addEventListener("submit",b=>{b.preventDefault();const i=t.querySelector("#unlock-pass"),c=i?i.value:"";c&&chrome.runtime.sendMessage({action:"VERIFY_PASSWORD",password:c},o=>{o&&o.success?(p&&chrome.runtime.sendMessage({action:"UNLOCK_TAB_PROTECTED"}).catch(()=>{}),F()):(y(o?o.error:"Incorrect password."),i&&(i.value="",i.focus()))})});const n=t.querySelector("#btn-goto-forgot");n&&n.addEventListener("click",()=>{s="FORGOT",d()});const a=t.querySelector("#btn-goto-emergency");a&&a.addEventListener("click",()=>{s="EMERGENCY_RESET",d()});const f=t.querySelector("#recovery-verify-form");f&&f.addEventListener("submit",b=>{b.preventDefault();const i=t.querySelector("#recovery-input"),c=i?i.value.trim():"";c&&chrome.runtime.sendMessage({action:"VERIFY_RECOVERY_KEY",recoveryKey:c},o=>{o&&o.valid?(C=c,s="RESET",d()):(y(o?o.error:"Invalid recovery key."),o&&o.emergencyMode&&setTimeout(()=>{s="EMERGENCY_RESET",d()},2e3))})});const u=t.querySelector("#btn-back-to-unlock");u&&u.addEventListener("click",()=>{s="UNLOCK",d()});const g=t.querySelector("#new-password-form");g&&g.addEventListener("submit",b=>{b.preventDefault();const i=t.querySelector("#new-pass").value,c=t.querySelector("#confirm-pass").value;if(i.length<6){y("Password must be at least 6 characters long.");return}if(i!==c){y("Passwords do not match.");return}chrome.runtime.sendMessage({action:"RESET_PASSWORD_WITH_RECOVERY",recoveryKey:C,newPassword:i},o=>{o&&o.success?(k=o.newRecoveryKey,s="NEW_KEY_MODAL",d()):y(o?o.error:"Failed to reset password.")})});const M=t.querySelector("#emergency-password-form");M&&M.addEventListener("submit",b=>{b.preventDefault();const i=t.querySelector("#emergency-pass").value,c=t.querySelector("#emergency-confirm").value;if(i.length<6){y("Password must be at least 6 characters long.");return}if(i!==c){y("Passwords do not match.");return}chrome.runtime.sendMessage({action:"EMERGENCY_RESET",newPassword:i},o=>{o&&o.success?(k=o.newRecoveryKey,s="NEW_KEY_MODAL",d()):y(o?o.error:"Emergency reset failed.")})});const v=t.querySelector("#btn-copy-new-key");v&&v.addEventListener("click",()=>{navigator.clipboard.writeText(k).then(()=>{v.innerText="Copied!",setTimeout(()=>{v&&(v.innerText="Copy Key")},2e3)})});const D=t.querySelector("#btn-finish-unlock");D&&D.addEventListener("click",()=>{F()})}function y(e){if(!t)return;const n=t.querySelector("#error-message");n&&(n.innerHTML=`<div class="alert-error">${e}</div>`)}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",L):L()})();
