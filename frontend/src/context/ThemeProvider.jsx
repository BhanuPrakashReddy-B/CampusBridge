import { useEffect, useState } from "react";
import { ThemeContext } from "./ThemeContext";
import { THEMES, THEME_STORAGE_KEY } from "../constants/theme.constants";
import { DEFAULT_THEME } from "../config/app.config";

const getSavedTheme = () => {
    try {
        const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);

        return Object.values(THEMES).includes(savedTheme)
            ? savedTheme
            : DEFAULT_THEME;
    } catch {
        return DEFAULT_THEME;
    }
};

const getSystemTheme = () => {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
        ? THEMES.DARK
        : THEMES.LIGHT;
};

export default function ThemeProvider({ children }) {
    const [theme, setTheme] = useState(getSavedTheme);
    const [systemTheme, setSystemTheme] = useState(getSystemTheme);

    const resolvedTheme = theme === THEMES.SYSTEM
        ? systemTheme
        : theme;

    useEffect(() => {
        const mediaQuery = window.matchMedia(
            "(prefers-color-scheme: dark)"
        );

        const handleChange = (event) => {
            setSystemTheme(
                event.matches ? THEMES.DARK : THEMES.LIGHT
            );
        };

        mediaQuery.addEventListener("change", handleChange);

        return () => {
            mediaQuery.removeEventListener("change", handleChange);
        };
    }, []);

    useEffect(() => {
        document.documentElement.classList.toggle(
            "dark",
            resolvedTheme === THEMES.DARK
        );

        document.documentElement.style.colorScheme = resolvedTheme;

        try {
            localStorage.setItem(THEME_STORAGE_KEY, theme);
        } catch {
            // Theme remains usable when storage is unavailable.
        }
    }, [theme, resolvedTheme]);

    const changeTheme = (newTheme) => {
        if (Object.values(THEMES).includes(newTheme)) {
            setTheme(newTheme);
        }
    };

    const toggleTheme = () => {
        setTheme(
            resolvedTheme === THEMES.DARK
                ? THEMES.LIGHT
                : THEMES.DARK
        );
    };

    return (
        <ThemeContext.Provider
            value={{
                theme,
                resolvedTheme,
                isDark: resolvedTheme === THEMES.DARK,
                changeTheme,
                toggleTheme
            }}
        >
            {children}
        </ThemeContext.Provider>
    );
}