import { cn } from "../../utils/cn";

export default function Skeleton({ className, ...props }) {
    return (
        <div
            aria-hidden="true"
            className={cn("skeleton", className)}
            {...props}
        />
    );
}