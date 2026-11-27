# Personal Browser Lock – Chrome Extension (Manifest V3)

> **Developed by [Abu Torab Mostakim](https://github.com/Mostakim15)**

A lightweight, modern, offline-first personal Chrome Browser Lock Extension built with **React**, **JavaScript**, **Tailwind CSS**, and **Manifest V3**.

Protect your active browsing sessions with a private master password, secure PBKDF2 encryption, automated idle locking, and a full-screen lock overlay with recovery mechanisms.

---

## 🎨 Visual Identity & Color Palette

Built with a natural, minimal, and premium aesthetic:

- **Deep Forest Green**: `#0C3B2E` — Primary buttons, headers, and full-screen lock background
- **Natural Green**: `#6D9773` — Secondary buttons, success indicators, and accents
- **Warm Brown**: `#BB8A52` — Highlights and secondary actions
- **Golden Yellow**: `#FFBA00` — Lock icons, badges, and warning accents
- **Main Background**: `#F3F4EE` — Soft, clean page background
- **Card Background**: `#FFFFFF` — Elevated cards with soft shadows
- **Primary Text**: `#26352D` — High-contrast, clean typography
- **Soft Border**: `#DDE5DA` — Subtle separators and input borders

---

## 🚀 Key Features

1. **First-Time Password Setup & Strength Evaluator**
   - Clean onboarding welcome screen.
   - Master password creation with live password strength scoring.
   - Confirmation validation and 100,000-iteration PBKDF2 Web Crypto hashing.
2. **Unique Recovery Key Generation**
   - Automatically generates a 16-character cryptographic recovery key (`XXXX-XXXX-XXXX-XXXX`).
   - One-click copy with verification confirmation.
   - Plain-text passwords and recovery keys are **never** stored.
3. **Immediate Startup Browser Lock (`lock.html`)**
   - Automatically locks your browser as soon as Chrome is opened.
   - Launches a dedicated full-screen lock screen and locks all tabs before any website or search can be accessed.
   - Can be toggled in Settings (`Lock on Browser Startup`).
4. **Protected Websites / URL Section**
   - Add specific domains (e.g., `youtube.com`, `facebook.com`, `gmail.com`).
   - Whenever any protected website is opened, it immediately halts and asks for your master password.
   - Includes one-click "+ Protect This Site" to quickly add the currently active tab.
5. **Manual Instant Lock**
   - Click **"Lock Now"** in the popup to instantly display an isolated full-screen lock screen over all open HTTP/HTTPS tabs.
   - Real-time synchronization across all tabs and browser windows.
6. **Isolated Content Script Lock Overlay**
   - Uses **Shadow DOM** (`#browser-lock-root-host`) to ensure host page CSS and dark modes cannot distort the lock screen.
   - Prevents page interaction and scrolling while locked.
7. **Idle Detection & Auto Lock**
   - Configurable timeout: **1 min, 5 min, 10 min, 15 min, 30 min**.
   - Monitors user inactivity via the `chrome.idle` API.
   - Automatically locks tabs when idle and restores settings across browser restarts.
8. **Recovery Key System with 10-Attempt Limit**
   - "Forgot Password" allows resetting the master password using the Recovery Key.
   - Persistent attempt counter; 10 failed attempts permanently trigger Emergency Reset mode to protect against brute-force attacks.
   - Successfully resetting password automatically generates a new Recovery Key and invalidates the old key.
9. **Emergency Password Reset Shortcut (`CTRL + SHIFT + ALT + P`)**
   - In case both password and recovery key are lost, hold `CTRL + SHIFT + ALT + P` simultaneously on the lock screen for **5 seconds**.
   - Displays a live 5-second progress indicator.
   - Releasing any key early aborts the reset immediately.
   - After 5 seconds of continuous holding, the old credentials are removed, and the user is prompted to set a new password.

---

## 📁 Project Structure

```
browser-lock/
├── dist/                              # Compiled, load-ready Chrome extension
│   ├── manifest.json                  # Manifest V3 specification
│   ├── service-worker.js              # Background service worker (ES module)
│   ├── index.html                     # Popup entry point
│   ├── content/
│   │   └── lock-overlay.js            # Content script lock overlay (Shadow DOM)
│   ├── icons/                         # 16px, 32px, 48px, 128px PNG icons
│   └── assets/                        # Compiled React components & CSS
│
├── public/                            # Extension static assets
│   ├── manifest.json
│   └── icons/
│
├── src/
│   ├── background/
│   │   └── service-worker.js          # Background service worker (state & idle)
│   ├── content/
│   │   └── lock-overlay.js            # Isolated Shadow DOM lock overlay
│   ├── services/
│   │   ├── securityService.js         # PBKDF2 hashing, salt generation, recovery keys
│   │   ├── storageService.js          # chrome.storage.local wrapper & fallback
│   │   └── authService.js             # Business logic for lock/unlock/recovery
│   ├── components/
│   │   ├── Welcome.jsx                # First-time onboarding screen
│   │   ├── SetupPassword.jsx          # Master password creation form
│   │   ├── RecoveryDisplay.jsx        # Recovery key presentation & copy
│   │   ├── Dashboard.jsx              # Main status and Lock Now screen
│   │   ├── LockScreen.jsx             # Popup lock view
│   │   ├── ForgotPassword.jsx         # Recovery key verification screen
│   │   ├── ResetPassword.jsx          # New password setup after recovery
│   │   ├── ChangePassword.jsx         # Update master password form
│   │   └── Settings.jsx               # Preferences & idle timeout settings
│   ├── styles/
│   │   └── index.css                  # Tailwind styles and animations
│   ├── App.jsx                        # Main state machine
│   └── main.jsx                       # React DOM root
│
├── test/
│   └── extension.test.js              # Automated test suite (37 tests)
├── package.json
├── tailwind.config.js
└── vite.config.js
```

---

## 🛠️ Installation Instructions

### 1. Build the Extension
Ensure dependencies are installed and the build is generated:
```bash
npm install
npm run build
```
This produces the complete unpacked extension inside the `dist/` folder.

### 2. Load into Google Chrome / Edge / Brave
1. Open Google Chrome and navigate to:
   ```
   chrome://extensions/
   ```
2. Toggle on **Developer mode** in the top-right corner.
3. Click the **Load unpacked** button in the top-left corner.
4. Select the `dist` folder located in:
   ```
   d:\Extension\Browser look\dist
   ```
5. The **Personal Browser Lock** extension is now installed and active! Pin it to your Chrome toolbar for easy access.

---

## 🧪 Testing Checklist & Verification Guide

Follow these steps to test all 16 required features:

| Feature | How to Test | Expected Result |
| :--- | :--- | :--- |
| **First Installation** | Open extension popup for the first time | Shows Welcome screen and Step 1 of 2 (Setup Master Password). |
| **Password Validation** | Enter a password < 6 characters or mismatch | Displays error message; button does not submit. |
| **Recovery Key Display** | Enter valid matching passwords | Displays 16-character key with "Copy" button; requires checkbox confirmation to proceed. |
| **Secure Storage** | Inspect `chrome.storage.local` | Only salted PBKDF2 hashes are stored. Plaintext passwords never exist in storage. |
| **Manual Lock** | Click **"Lock Now"** on the Dashboard | All open web tabs (`http://` and `https://`) immediately show the full-screen lock overlay. |
| **Password Unlock** | Enter correct master password in overlay or popup | Lock screen disappears immediately across all tabs. |
| **Incorrect Password** | Enter incorrect password | Shows "Incorrect master password" error; tabs remain locked. |
| **Persistence** | Lock browser, then restart Chrome | Lock state persists upon relaunching. |
| **New Tabs Protected** | Open a new tab (e.g. `https://wikipedia.org`) while locked | Content script immediately locks the tab at `document_start`. |
| **Auto Lock** | Enable Auto Lock in Settings (e.g. 1 min) and leave computer idle | Automatically locks once the idle detection triggers. |
| **Change Password** | Go to Dashboard -> Change Master Password | Requires old password verification, saves new password, generates a brand new Recovery Key. |
| **Key Invalidation** | Attempt to use the old recovery key | Old key is rejected. |
| **Forgot Password** | Click "Forgot Password?" on lock screen and input Recovery Key | Accepts key and opens "Set New Master Password" screen. |
| **10-Attempt Limit** | Enter 10 incorrect recovery keys | Displays attempt countdown; on 10th failure, triggers Emergency Reset mode. |
| **Emergency Shortcut** | On lock screen, hold <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Alt</kbd> + <kbd>P</kbd> | Shows animated 5-second progress indicator. |
| **Shortcut Early Release** | Release any of the 4 keys before 5.0 seconds | Progress bar cancels immediately; reset is aborted. |
| **Emergency Reset Complete**| Hold the 4 keys for full 5 seconds | Resets old credentials and displays New Password Setup screen. |

---

## ⚠️ Important Functional Limitations

This extension is built for **personal browsing privacy** on shared computers and laptops. It is **not** an operating-system-level security sandbox:

1. **Chrome Internal Pages**: By Chrome security architecture, extension content scripts cannot be injected into internal browser URLs (`chrome://`, `chrome-extension://`, `chrome://settings`, or Chrome Web Store pages).
2. **DevTools & Browser Profile Management**: A tech-savvy user with physical access could disable or remove extensions via `chrome://extensions` or launch an alternate browser profile.
3. **Emergency Shortcut Limitation**: The `Ctrl + Shift + Alt + P` shortcut is an intentional local recovery mechanism so the owner is never permanently locked out. Anyone with physical access who holds this combination can reset the lock.
4. **Not a Replacement for OS Lock**: Always use OS-level screen locks (`Win + L` on Windows or `Cmd + Ctrl + Q` on macOS) when leaving your device unattended in untrusted environments.
