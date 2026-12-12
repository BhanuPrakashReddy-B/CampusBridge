import { LoaderCircle } from "lucide-react";
import { cn } from "../../utils/cn";

const sizes = {
    sm: "size-4",
    md: "size-6",
    lg: "size-9",
    xl: "size-12"
};

export default function Spinner({
    size = "md",
    label = "Loading...",
    className
}) {
    return (
        <div
            role="status"
            className={cn(
                "inline-flex items-center justify-center gap-2",
                className
            )}
        >
            <LoaderCircle
                aria-hidden="true"
                className={cn(
                    "animate-spin text-primary-text",
                    sizes[size]
                )}
            />

            <span className="sr-only">{label}</span>
        </div>
    );
}