/**
 * Comprehensive Automated Test Suite
 * Tests crypto hashing, storage serialization, recovery key logic, attempt limits, and emergency reset.
 */

import { securityService } from '../src/services/securityService.js';
import { storageService } from '../src/services/storageService.js';
import { authService } from '../src/services/authService.js';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✓ ${message}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    failed++;
  }
}

async function runTests() {
  console.log('--- TEST SUITE 1: Security Service (Web Crypto PBKDF2) ---');

  // 1. Password Hashing and Verification
  const testPassword = 'MySecretPassword#2026';
  const hashResult = await securityService.hashWithSalt(testPassword);
  assert(hashResult.hash && hashResult.hash.length === 64, 'PBKDF2 SHA-256 produces 64-char hex hash');
  assert(hashResult.salt && hashResult.salt.length === 32, '16-byte random salt produces 32-char hex');

  const isMatch = await securityService.verifyHash(testPassword, hashResult.hash, hashResult.salt);
  assert(isMatch === true, 'Correct password verification succeeds');

  const isWrongMatch = await securityService.verifyHash('WrongPassword123', hashResult.hash, hashResult.salt);
  assert(isWrongMatch === false, 'Incorrect password verification fails');

  // 2. Recovery Key Generation & Format
  const recKey1 = securityService.generateRecoveryKey();
  const recKey2 = securityService.generateRecoveryKey();
  assert(recKey1 !== recKey2, 'Generated recovery keys are unique');
  assert(/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(recKey1), `Recovery key follows XXXX-XXXX-XXXX-XXXX format (${recKey1})`);

  // 3. Password Strength
  const weak = securityService.evaluatePassword('123');
  const strong = securityService.evaluatePassword('CorrectHorseBattery99!');
  assert(weak.score <= 1, 'Short password marked weak');
  assert(strong.score >= 3, 'Complex password marked strong');

  console.log('\n--- TEST SUITE 2: First-Time Setup & Secure Storage ---');

  // 4. First-time setup
  const setupResult = await authService.setupMasterPassword('MasterPass#2026');
  assert(setupResult.recoveryKey && setupResult.recoveryKey.length === 19, 'First-time setup generates recovery key');

  const authData = await storageService.getAuthData();
  assert(authData.isConfigured === true, 'Auth configured flag is true');
  assert(!JSON.stringify(authData).includes('MasterPass#2026'), 'Plain-text password is NEVER saved in storage');
  assert(!JSON.stringify(authData).includes(setupResult.recoveryKey), 'Plain-text recovery key is NEVER saved in storage');

  console.log('\n--- TEST SUITE 3: Lock & Unlock Workflow ---');

  // 5. Manual Lock
  await authService.lockBrowser();
  let lockState = await storageService.getLockState();
  assert(lockState.isLocked === true, 'Browser lock state is active (isLocked: true)');

  // 6. Incorrect Password Unlock
  const badUnlock = await authService.unlockBrowser('WrongPass');
  assert(badUnlock.success === false, 'Unlock fails with wrong password');
  lockState = await storageService.getLockState();
  assert(lockState.isLocked === true, 'Browser remains locked after failed attempt');

  // 7. Correct Password Unlock
  const goodUnlock = await authService.unlockBrowser('MasterPass#2026');
  assert(goodUnlock.success === true, 'Unlock succeeds with correct password');
  lockState = await storageService.getLockState();
  assert(lockState.isLocked === false, 'Browser lock state is now unlocked (isLocked: false)');

  console.log('\n--- TEST SUITE 4: Change Password & Key Invalidation ---');

  const oldRecoveryKey = setupResult.recoveryKey;
  const changeResult = await authService.changePassword('MasterPass#2026', 'NewMasterPass#2027');
  assert(changeResult.newRecoveryKey !== oldRecoveryKey, 'New distinct recovery key is generated');

  // Verify old password no longer works
  const oldPassWorks = await authService.verifyPassword('MasterPass#2026');
  assert(oldPassWorks === false, 'Old password is no longer valid');

  // Verify new password works
  const newPassWorks = await authService.verifyPassword('NewMasterPass#2027');
  assert(newPassWorks === true, 'New password is valid');

  // Verify old recovery key is now invalid
  const oldKeyCheck = await authService.verifyRecoveryKey(oldRecoveryKey);
  assert(oldKeyCheck.valid === false, 'Old recovery key is invalidated');

  // Verify new recovery key is valid
  const newKeyCheck = await authService.verifyRecoveryKey(changeResult.newRecoveryKey);
  assert(newKeyCheck.valid === true, 'New recovery key is verified successfully');

  console.log('\n--- TEST SUITE 5: 10-Attempt Limit & Emergency Reset Mode ---');

  // Reset failed counter to 0 for testing attempt counting
  await storageService.setSecurityState({ failedRecoveryAttempts: 0, isEmergencyMode: false, lastAttemptAt: null });

  for (let i = 1; i <= 9; i++) {
    const attempt = await authService.verifyRecoveryKey('INVALID-KEY-TEST');
    assert(attempt.valid === false && attempt.emergencyMode === false, `Attempt ${i} fails, emergencyMode is false (Remaining: ${attempt.remainingAttempts})`);
  }

  // 10th failed attempt triggers emergency mode
  const tenthAttempt = await authService.verifyRecoveryKey('INVALID-KEY-TEST');
  assert(tenthAttempt.valid === false && tenthAttempt.emergencyMode === true, '10th failed attempt activates Emergency Mode');

  // 11th attempt is blocked by emergency mode
  const blockedAttempt = await authService.verifyRecoveryKey(changeResult.newRecoveryKey);
  assert(blockedAttempt.valid === false && blockedAttempt.emergencyMode === true, 'Further attempts blocked in Emergency Mode');

  console.log('\n--- TEST SUITE 6: Emergency Reset Shortcut & Restoration ---');

  // Execute emergency reset (simulating CTRL+SHIFT+ALT+P 5-second hold)
  const emergencyResult = await authService.executeEmergencyReset('EmergencyMaster#999');
  assert(emergencyResult.newRecoveryKey && emergencyResult.newRecoveryKey.length === 19, 'Emergency reset generates new recovery key');

  const postEmergencyAuth = await storageService.getAuthData();
  assert(postEmergencyAuth.isConfigured === true, 'Auth data reconfigured with emergency password');

  const secState = await storageService.getSecurityState();
  assert(secState.isEmergencyMode === false && secState.failedRecoveryAttempts === 0, 'Security state and attempt counter reset to 0');

  const verifyEmergencyPass = await authService.verifyPassword('EmergencyMaster#999');
  assert(verifyEmergencyPass === true, 'New password set via Emergency Reset is verified successfully');

  console.log('\n--- TEST SUITE 7: Protected URLs & Startup Lock Settings ---');

  // Test Startup Lock
  await storageService.setStartupLock(true);
  const startupLockVal = await storageService.getStartupLock();
  assert(startupLockVal === true, 'Startup Lock default/setting is true');

  // Test URL Protection
  await storageService.setProtectedUrls([]);
  const addedList = await storageService.addProtectedUrl('https://www.facebook.com/messages');
  assert(addedList.includes('facebook.com') && !addedList.includes('www.facebook.com'), 'URL normalized to clean domain (facebook.com)');

  await storageService.addProtectedUrl('youtube.com');
  let currentList = await storageService.getProtectedUrls();
  assert(currentList.length === 2 && currentList.includes('youtube.com'), 'Multiple protected URLs saved successfully');

  // Duplicate check
  await storageService.addProtectedUrl('https://youtube.com/');
  currentList = await storageService.getProtectedUrls();
  assert(currentList.length === 2, 'Duplicates are prevented');

  // Removal
  const afterRemove = await storageService.removeProtectedUrl('facebook.com');
  assert(!afterRemove.includes('facebook.com') && afterRemove.includes('youtube.com'), 'Website removed from protected list');

  console.log(`\n==============================================`);
  console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log(`==============================================`);

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Test runner encountered unexpected error:', err);
  process.exit(1);
});
