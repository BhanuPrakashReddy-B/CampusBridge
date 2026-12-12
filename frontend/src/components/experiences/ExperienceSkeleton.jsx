import Skeleton from "../ui/Skeleton";

export default function ExperienceSkeleton() {
    return (
        <div
            aria-hidden="true"
            className="feature-subpanel card-surface space-y-5 p-4 sm:p-6"
        >
            {/* AUTHOR */}

            <div className="flex items-center gap-3">
                <Skeleton className="size-11 shrink-0 rounded-full" />

                <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-36 max-w-full" />
                    <Skeleton className="h-3 w-48 max-w-full" />
                    <Skeleton className="h-3 w-20" />
                </div>
            </div>

            {/* COMPANY */}

            <div className="flex items-center gap-4 rounded-2xl bg-surface-secondary p-4">
                <Skeleton className="size-14 shrink-0 rounded-xl" />

                <div className="flex-1 space-y-3">
                    <Skeleton className="h-5 w-32 max-w-full" />
                    <Skeleton className="h-4 w-48 max-w-full" />
                </div>
            </div>

            {/* BADGES */}

            <div className="flex flex-wrap gap-2">
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-6 w-16" />
            </div>

            {/* DESCRIPTION */}

            <div className="space-y-3">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-2/3" />
            </div>

            {/* TAGS */}

            <div className="flex gap-2">
                <Skeleton className="h-6 w-14" />
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-6 w-16" />
            </div>

            {/* ACTIONS */}

            <div className="flex items-center gap-5 border-t border-border pt-4">
                <Skeleton className="h-5 w-10" />
                <Skeleton className="h-5 w-10" />
                <Skeleton className="h-5 w-12" />
                <Skeleton className="ml-auto size-5" />
            </div>
        </div>
    );
}