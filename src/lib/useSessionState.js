import { useEffect, useState } from 'react';

/** Like useState, but survives tab/view switches and reloads within the browser session. */
export function useSessionState(key, initialValue) {
  const storageKey = `bench:session:${key}`;
  const [value, setValue] = useState(() => {
    try {
      const stored = sessionStorage.getItem(storageKey);
      return stored === null ? initialValue : JSON.parse(stored);
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      // Session storage unavailable or full: state still works in memory.
    }
  }, [storageKey, value]);

  return [value, setValue];
}
