import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "../../utils/cn";

export default function Input({
    label,
    error,
    helperText,
    type = "text",
    icon: Icon,
    id,
    className,
    ref,
    ...props
}) {
    const generatedId = useId();
    const inputId = id || generatedId;

    const [showPassword, setShowPassword] = useState(false);

    const isPassword = type === "password";

    const inputType = isPassword && showPassword
        ? "text"
        : type;

    const descriptionId = error || helperText
        ? `${inputId}-description`
        : undefined;

    return (
        <div className="w-full">
            {label && (
                <label
                    htmlFor={inputId}
                    className="mb-2 block text-sm font-medium text-foreground"
                >
                    {label}
                    {props.required && (
                        <span className="ml-1 text-danger">*</span>
                    )}
                </label>
            )}

            <div className="relative">
                {Icon && (
                    <Icon
                        size={18}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                    />
                )}

                <input
                    id={inputId}
                    ref={ref}
                    type={inputType}
                    aria-invalid={Boolean(error)}
                    aria-describedby={descriptionId}
                    className={cn(
                        "min-h-11 w-full rounded-xl border",
                        "bg-surface px-4 py-3 text-sm text-foreground",
                        "outline-none shadow-sm transition-[border-color,box-shadow] duration-200",
                        "focus:border-primary focus:ring-4 focus:ring-primary/15",
                        "disabled:cursor-not-allowed disabled:opacity-60",
                        error ? "border-danger" : "border-border-strong",
                        Icon && "pl-11",
                        isPassword && "pr-12",
                        className
                    )}
                    {...props}
                />

                {isPassword && (
                    <button
                        type="button"
                        disabled={props.disabled}
                        aria-pressed={showPassword}
                        aria-controls={inputId}
                        aria-label={
                            showPassword ? "Hide password" : "Show password"
                        }
                        onClick={() => setShowPassword((previous) => !previous)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted hover:text-foreground"
                    >
                        {showPassword
                            ? <EyeOff size={18} />
                            : <Eye size={18} />
                        }
                    </button>
                )}
            </div>

            {(error || helperText) && (
                <p
                    id={descriptionId}
                    className={cn(
                        "mt-1.5 text-xs",
                        error ? "text-danger" : "text-muted"
                    )}
                >
                    {error || helperText}
                </p>
            )}
        </div>
    );
}