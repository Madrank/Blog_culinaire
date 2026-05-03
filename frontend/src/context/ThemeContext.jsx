import { createContext, useContext, useEffect, useState } from 'react';
const ThemeContext = createContext();
export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'light';
    const s = localStorage.getItem('theme');
    return s || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  });
  useEffect(() => { localStorage.setItem('theme', theme); document.documentElement.classList.toggle('dark', theme === 'dark'); }, [theme]);
  return <ThemeContext.Provider value={{ theme, toggle: () => setTheme(p => p === 'light' ? 'dark' : 'light') }}>{children}</ThemeContext.Provider>;
};
export const useTheme = () => useContext(ThemeContext);
