import React, { createContext, useContext, useEffect, useState } from 'react';

// The theme follows the browser/OS setting. index.html applies the same rule
// before first paint, so keep the two in sync.
const DARK_QUERY = '(prefers-color-scheme: dark)';

// Key used by the earlier manual toggle; cleared so old choices don't linger
const LEGACY_STORAGE_KEY = 'themePreference';

const ThemeContext = createContext();

const systemPrefersDark = () => window.matchMedia(DARK_QUERY).matches;

export const ThemeProvider = ({ children }) => {
    const [isDarkMode, setIsDarkMode] = useState(systemPrefersDark);

    // Apply the theme class on <html>
    useEffect(() => {
        document.documentElement.classList.toggle('dark', isDarkMode);
    }, [isDarkMode]);

    // Follow live changes to the browser/OS theme
    useEffect(() => {
        localStorage.removeItem(LEGACY_STORAGE_KEY);

        const media = window.matchMedia(DARK_QUERY);
        const handleChange = (event) => setIsDarkMode(event.matches);
        media.addEventListener('change', handleChange);
        return () => media.removeEventListener('change', handleChange);
    }, []);

    return (
        <ThemeContext.Provider value={{ theme: isDarkMode ? 'dark' : 'light', isDarkMode }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
};
