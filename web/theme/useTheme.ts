import { useEffect, useState } from 'react';

export type Theme = 'dark' | 'light';
const KEY = 'ss.theme';

/** Dark unless the user picked light. (Mirrors the inline script in index.html.) */
export function readTheme(): Theme {
  return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark';
}

export function useTheme(): { theme: Theme; toggle: () => void } {
  const [theme, setTheme] = useState<Theme>(readTheme);
  useEffect(() => {
    document.documentElement.dataset.theme = theme === 'dark' ? 'mocha' : 'light';
    document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!.content = theme === 'dark' ? '#1e1e2e' : '#f4f4f5';
    localStorage.setItem(KEY, theme);
  }, [theme]);
  return { theme, toggle: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')) };
}
