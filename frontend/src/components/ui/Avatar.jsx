import { useState } from "react";
import { UserRound } from "lucide-react";
import { cn } from "../../utils/cn";

const sizes = {
    xs: "size-7 text-xs",
    sm: "size-9 text-sm",
    md: "size-11 text-base",
    lg: "size-16 text-xl",
    xl: "size-24 text-3xl"
};

const colors = [
    "bg-indigo-700",
    "bg-emerald-700",
    "bg-blue-700",
    "bg-violet-700",
    "bg-teal-700",
    "bg-rose-700"
];

const getInitials = (name) => {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word.charAt(0).toUpperCase())
        .join("");
};

const getAvatarColor = (name) => {
    const total = Array.from(name).reduce(
        (sum, character) => sum + character.charCodeAt(0),
        0
    );

    return colors[total % colors.length];
};

export default function Avatar({
    src,
    name = "",
    size = "md",
    online = false,
    className
}) {
    const [failedSrc, setFailedSrc] = useState(null);

    const displayName = typeof name === "string" ? name : "";
    const initials = getInitials(displayName);

    return (
        <div className={cn("relative shrink-0", className)}>
            <div
                role="img"
                aria-label={displayName || "User avatar"}
                className={cn(
                    "flex items-center justify-center overflow-hidden",
                    "rounded-full font-semibold text-white",
                    sizes[size],
                    getAvatarColor(displayName)
                )}
            >
                {src && failedSrc !== src ? (
                    <img
                        src={src}
                        alt=""
                        loading="lazy"
                        onError={() => setFailedSrc(src)}
                        className="size-full object-cover"
                    />
                ) : initials ? (
                    initials
                ) : (
                    <UserRound className="size-1/2" />
                )}
            </div>

            {online && (
                <span
                    aria-label="Online"
                    className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-surface bg-emerald-500"
                />
            )}
        </div>
    );
}