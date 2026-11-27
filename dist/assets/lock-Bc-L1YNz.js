import"./modulepreload-polyfill-B5Qt9EMX.js";(function(){const d=document.getElementById("card-content"),y=document.getElementById("shortcut-progress-container"),E=document.getElementById("shortcut-progress-bar"),v=document.getElementById("shortcut-status-text");let n="UNLOCK",k="",h="",l=null,u=null,x=null;const w=5e3,p=new Set;function i(){d&&(n==="UNLOCK"?d.innerHTML=`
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
      `:n==="FORGOT"?d.innerHTML=`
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
      `:n==="RESET"?d.innerHTML=`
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
      `:n==="EMERGENCY"?d.innerHTML=`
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
      `:n==="NEW_KEY"&&(d.innerHTML=`
        <div class="icon-circle" style="background: rgba(109, 151, 115, 0.2);">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#6D9773" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
          </svg>
        </div>
        <h1 class="title">New Recovery Key</h1>
        <p class="subtitle">Save this new key safely. Your old recovery key is now permanently invalidated.</p>

        <div class="recovery-key-box">${h}</div>

        <div style="display: flex; gap: 10px; margin-top: 18px;">
          <button type="button" class="btn-secondary" id="btn-copy-key" style="margin-top:0; flex: 1;">
            Copy Key
          </button>
          <button type="button" class="btn-primary" id="btn-finish" style="flex: 1.5;">
            Start Browsing
          </button>
        </div>
      `),M())}function M(){const e=document.getElementById("unlock-form");e&&e.addEventListener("submit",c=>{c.preventDefault();const s=document.getElementById("unlock-pass"),r=s?s.value:"";r&&chrome.runtime.sendMessage({action:"VERIFY_PASSWORD",password:r},t=>{t&&t.success?B():(a(t?t.error:"Incorrect master password."),s&&(s.value="",s.focus()))})});const o=document.getElementById("btn-goto-forgot");o&&o.addEventListener("click",()=>{n="FORGOT",i()});const m=document.getElementById("btn-goto-emergency");m&&m.addEventListener("click",()=>{n="EMERGENCY",i()});const g=document.getElementById("recovery-form");g&&g.addEventListener("submit",c=>{c.preventDefault();const s=document.getElementById("recovery-input"),r=s?s.value.trim():"";r&&chrome.runtime.sendMessage({action:"VERIFY_RECOVERY_KEY",recoveryKey:r},t=>{t&&t.valid?(k=r,n="RESET",i()):(a(t?t.error:"Invalid recovery key."),t&&t.emergencyMode&&setTimeout(()=>{n="EMERGENCY",i()},2e3))})});const b=document.getElementById("btn-back-unlock");b&&b.addEventListener("click",()=>{n="UNLOCK",i()});const I=document.getElementById("new-password-form");I&&I.addEventListener("submit",c=>{c.preventDefault();const s=document.getElementById("new-pass").value,r=document.getElementById("confirm-pass").value;if(s.length<6){a("Password must be at least 6 characters.");return}if(s!==r){a("Passwords do not match.");return}chrome.runtime.sendMessage({action:"RESET_PASSWORD_WITH_RECOVERY",recoveryKey:k,newPassword:s},t=>{t&&t.success?(h=t.newRecoveryKey,n="NEW_KEY",i()):a(t?t.error:"Failed to reset password.")})});const T=document.getElementById("emergency-form");T&&T.addEventListener("submit",c=>{c.preventDefault();const s=document.getElementById("em-pass").value,r=document.getElementById("em-confirm").value;if(s.length<6){a("Password must be at least 6 characters.");return}if(s!==r){a("Passwords do not match.");return}chrome.runtime.sendMessage({action:"EMERGENCY_RESET",newPassword:s},t=>{t&&t.success?(h=t.newRecoveryKey,n="NEW_KEY",i()):a(t?t.error:"Emergency reset failed.")})});const f=document.getElementById("btn-copy-key");f&&f.addEventListener("click",()=>{navigator.clipboard.writeText(h).then(()=>{f.innerText="Copied!",setTimeout(()=>{f&&(f.innerText="Copy Key")},2e3)})});const L=document.getElementById("btn-finish");L&&L.addEventListener("click",()=>{B()})}function a(e){const o=document.getElementById("error-message");o&&(o.innerHTML=`<div class="alert-error">${e}</div>`)}function B(){typeof chrome<"u"&&chrome.tabs?chrome.tabs.query({currentWindow:!0},e=>{e&&e.length<=1?window.location.href="https://www.google.com":window.close()}):window.close()}window.addEventListener("keydown",e=>{p.add(e.key.toLowerCase());const o=e.ctrlKey||p.has("control"),m=e.shiftKey||p.has("shift"),g=e.altKey||p.has("alt"),b=e.key.toLowerCase()==="p"||p.has("p");o&&m&&g&&b&&(e.preventDefault(),l||K())}),window.addEventListener("keyup",e=>{p.delete(e.key.toLowerCase()),l&&S("Keys released early — Emergency Reset cancelled.")});function K(){x=Date.now(),R(0),u=setInterval(()=>{const e=Date.now()-x,o=Math.min(100,e/w*100);R(o,e)},50),l=setTimeout(()=>{clearInterval(u),l=null,u=null,n="EMERGENCY",i()},w)}function S(e){l&&(clearTimeout(l),l=null),u&&(clearInterval(u),u=null),y&&v&&(v.innerText=e,setTimeout(()=>{y&&(y.style.display="none")},1200))}function R(e,o=0){if(y&&E&&v){y.style.display="block",E.style.width=`${e}%`;const m=Math.max(0,(w-o)/1e3).toFixed(1);v.innerText=`Emergency Shortcut: Hold for 5s... (${m}s remaining)`}}i()})();
