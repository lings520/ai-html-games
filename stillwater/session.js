'use strict';

const SESSION_KEY = 'stillwater.session.v1';

// Claim the tab at either entry point, before a clone can carry its catches from the arcade to the lake.
(() => {
  try {
    const ownerKey = SESSION_KEY + '.window';
    const previousOwner = sessionStorage.getItem(ownerKey);
    const navigationType = performance.getEntriesByType('navigation')[0]?.type;
    if (window.opener) {
      // Popups copy storage but have their own target name, including across reloads.
      if (!window.name) window.name = 'stillwater-' + crypto.getRandomValues(new Uint32Array(4)).join('-');
      const restoringOldTally = previousOwner === null && ['reload', 'back_forward'].includes(navigationType);
      if (previousOwner !== window.name && !restoringOldTally) sessionStorage.removeItem(SESSION_KEY);
      sessionStorage.setItem(ownerKey, window.name);
    } else {
      // Duplicate tab copies an active document's marker. Leaving this page in the same tab clears it.
      if (navigationType === 'back_forward' && previousOwner !== null) sessionStorage.removeItem(SESSION_KEY);
      const markSessionActive = active => {
        try {
          if (active) sessionStorage.setItem(ownerKey, '');
          else sessionStorage.removeItem(ownerKey);
        } catch { /* Storage can become unavailable after the page loads. */ }
      };
      markSessionActive(true);
      window.addEventListener('pagehide', () => markSessionActive(false));
      window.addEventListener('pageshow', event => { if (event.persisted) markSessionActive(true); });
    }
  } catch { /* The game can still keep this visit in memory. */ }
})();
