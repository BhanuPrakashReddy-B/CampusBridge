import { AlertCircle, RefreshCw } from "lucide-react";
import Button from "../ui/Button";
import { cn } from "../../utils/cn";

export default function ErrorState({
    title = "Something went wrong",
    message = "We couldn't load this content. Please try again.",
    onRetry,
    className
}) {
    return (
        <div
            role="alert"
            className={cn(
                "flex flex-col items-center justify-center",
                "px-6 py-12 text-center",
                className
            )}
        >
            <div className="mb-5 rounded-3xl bg-danger-soft p-5 text-danger ring-4 ring-danger-soft/50">
                <AlertCircle size={32} />
            </div>

            <h3 className="text-xl font-bold">{title}</h3>

            <p className="mt-2 max-w-sm text-sm leading-relaxed text-secondary">
                {message}
            </p>

            {onRetry && (
                <Button
                    variant="outline"
                    leftIcon={RefreshCw}
                    onClick={onRetry}
                    className="mt-6"
                >
                    Try Again
                </Button>
            )}
        </div>
    );
}