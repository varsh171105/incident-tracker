import { createContext, useContext, useEffect, useState } from 'react';

/**
 * The app has no login (see README > Known limitations). Instead the person
 * using it types their name once; it is saved in localStorage and sent as the
 * author of status changes, comments and edits, so the timeline shows who did what.
 */

const STORAGE_KEY = 'incident-tracker:your-name';
const CurrentUserContext = createContext({ name: '', setName: () => {} });

function readStoredName() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    return ''; // storage can be blocked (e.g. some private browsing modes)
  }
}

export function CurrentUserProvider({ children }) {
  const [name, setName] = useState(readStoredName);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, name);
    } catch {
      // Not critical: the name just won't be remembered next time.
    }
  }, [name]);

  return <CurrentUserContext value={{ name, setName }}>{children}</CurrentUserContext>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCurrentUser() {
  return useContext(CurrentUserContext);
}
