import { cn } from "../../utils/cn";

const variants = {
    default: "bg-surface-secondary text-secondary",
    primary: "bg-primary-soft text-primary-text",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-danger",
    info: "bg-info-soft text-info",
    career: "bg-career text-white",
    community: "bg-community text-white",
    network: "bg-network text-white",
    ai: "bg-ai text-white",
    resume: "bg-resume text-white",
    bookmark: "bg-bookmark text-white"
};

export default function Badge({
    children,
    variant = "default",
    icon: Icon,
    className,
    ...props
}) {
    return (
        <span
            className={cn(
                "inline-flex items-center gap-1.5",
                "rounded-full px-2.5 py-1 text-xs font-semibold",
                variants[variant],
                className
            )}
            {...props}
        >
            {Icon && <Icon size={13} />}
            {children}
        </span>
    );
}