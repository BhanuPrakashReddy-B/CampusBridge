import { Sun, Moon, Monitor } from "lucide-react";
import { useTheme } from "../../hooks/useTheme";
import { THEMES } from "../../constants/theme.constants";
import { cn } from "../../utils/cn";
import Button from "./Button";

const themeOptions = [
    {
        value: THEMES.LIGHT,
        label: "Light",
        icon: Sun
    },
    {
        value: THEMES.DARK,
        label: "Dark",
        icon: Moon
    },
    {
        value: THEMES.SYSTEM,
        label: "System",
        icon: Monitor
    }
];

export default function ThemeToggle({
    compact = false,
    className
}) {
    const { theme, isDark, toggleTheme, changeTheme } = useTheme();

    if (compact) {
        return (
            <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                aria-label={
                    isDark ? "Switch to light theme" : "Switch to dark theme"
                }
                className={className}
            >
                {isDark ? <Sun size={21} /> : <Moon size={21} />}
            </Button>
        );
    }

    return (
        <div
            role="group"
            aria-label="Color theme"
            className={cn(
                "inline-flex flex-wrap gap-1 rounded-xl",
                "border border-border bg-surface-secondary p-1",
                className
            )}
        >
            {themeOptions.map((option) => {
                const Icon = option.icon;

                return (
                    <button
                        key={option.value}
                        type="button"
                        aria-pressed={theme === option.value}
                        onClick={() => changeTheme(option.value)}
                        className={cn(
                            "flex items-center gap-2 rounded-lg",
                            "px-3 py-2 text-sm font-medium transition-colors",
                            theme === option.value
                                ? "bg-primary text-white shadow-sm"
                                : "text-secondary hover:bg-surface-hover"
                        )}
                    >
                        <Icon size={16} />
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}