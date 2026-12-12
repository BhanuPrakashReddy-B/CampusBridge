import { useId } from "react";
import { cn } from "../../utils/cn";

export default function Textarea({
    label,
    error,
    helperText,
    rows = 4,
    id,
    className,
    ref,
    ...props
}) {
    const generatedId = useId();
    const inputId = id || generatedId;

    const descriptionId = error || helperText
        ? `${inputId}-description`
        : undefined;

    return (
        <div className="w-full">
            {label && (
                <label
                    htmlFor={inputId}
                    className="mb-2 block text-sm font-medium"
                >
                    {label}
                </label>
            )}

            <textarea
                id={inputId}
                ref={ref}
                rows={rows}
                aria-invalid={Boolean(error)}
                aria-describedby={descriptionId}
                className={cn(
                    "w-full resize-y rounded-xl border",
                    "bg-surface px-4 py-3 text-sm text-foreground",
                    "outline-none shadow-sm transition-[border-color,box-shadow] duration-200",
                    "focus:border-primary focus:ring-4 focus:ring-primary/15",
                    "disabled:cursor-not-allowed disabled:opacity-60",
                    error ? "border-danger" : "border-border-strong",
                    className
                )}
                {...props}
            />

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