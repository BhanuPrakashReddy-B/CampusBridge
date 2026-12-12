import { Inbox } from "lucide-react";
import Button from "../ui/Button";
import { cn } from "../../utils/cn";

export default function EmptyState({
    icon: Icon = Inbox,
    title = "Nothing here yet",
    description = "New content will appear here.",
    actionLabel,
    onAction,
    className
}) {
    return (
        <div
            className={cn(
                "flex flex-col items-center justify-center",
                "px-6 py-12 text-center",
                className
            )}
        >
            <div className="mb-5 rounded-3xl bg-linear-to-br from-indigo-600 to-violet-600 p-5 text-white shadow-lg shadow-indigo-500/20">
                <Icon size={32} />
            </div>

            <h3 className="text-xl font-bold">{title}</h3>

            <p className="mt-2 max-w-sm text-sm leading-relaxed text-secondary">
                {description}
            </p>

            {actionLabel && onAction && (
                <Button onClick={onAction} className="mt-6">
                    {actionLabel}
                </Button>
            )}
        </div>
    );
}