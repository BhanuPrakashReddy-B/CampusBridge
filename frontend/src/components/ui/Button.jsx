import { isValidElement } from "react";
import { motion as Motion } from "framer-motion";
import { LoaderCircle } from "lucide-react";
import { cn } from "../../utils/cn";

const variants = {
    primary: "bg-linear-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/20 hover:from-indigo-700 hover:to-violet-700",
    secondary: "bg-surface-secondary text-foreground hover:bg-surface-hover",
    outline: "border border-border-strong bg-surface hover:bg-surface-hover",
    ghost: "bg-transparent hover:bg-surface-hover",
    danger: "bg-red-700 text-white hover:bg-red-800",
    success: "bg-emerald-700 text-white hover:bg-emerald-800",
    gradient: "gradient-brand text-white hover:opacity-90"
};

const sizes = {
    sm: "h-9 px-3 text-sm",
    md: "h-11 px-4 text-sm",
    lg: "h-12 px-6 text-base",
    icon: "size-10"
};

// ---------------- RENDER ICON ----------------

const renderIcon = (Icon) => {
    if (!Icon) return null;

    if (isValidElement(Icon)) {
        return Icon;
    }

    return <Icon size={18} className="shrink-0" />;
};

// ---------------- BUTTON COMPONENT ----------------

export default function Button({
    children,
    variant = "primary",
    size = "md",
    type = "button",
    loading = false,
    disabled = false,
    fullWidth = false,
    leftIcon,
    rightIcon,
    className,
    ...props
}) {
    return (
        <Motion.button
            type={type}
            disabled={disabled || loading}
            aria-busy={loading}
            whileTap={
                disabled || loading
                    ? undefined
                    : { scale: 0.97 }
            }
            className={cn(
                "inline-flex items-center justify-center gap-2",
                "rounded-xl font-semibold transition-[background-color,box-shadow,transform] duration-200",
                "disabled:cursor-not-allowed disabled:opacity-60",
                variants[variant],
                sizes[size],
                fullWidth && "w-full",
                className
            )}
            {...props}
        >
            {loading ? (
                <LoaderCircle
                    size={18}
                    className="shrink-0 animate-spin"
                />
            ) : (
                renderIcon(leftIcon)
            )}

            {children}

            {!loading && renderIcon(rightIcon)}
        </Motion.button>
    );
}