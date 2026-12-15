import { useEffect, useState } from 'react';
import { getSessionStorage, loadFromStorage, saveToStorage } from '../utils/storage';

/** useState that is kept in sessionStorage, so it lasts for the browser tab. */
export const useSessionState = <T,>(
  key: string,
  isValid: (value: unknown) => value is T,
  fallback: T,
): [T, (value: T) => void] => {
  const [value, setValue] = useState(() => loadFromStorage(getSessionStorage(), key, isValid, fallback));

  useEffect(() => {
    saveToStorage(getSessionStorage(), key, value);
  }, [key, value]);

  return [value, setValue];
};
