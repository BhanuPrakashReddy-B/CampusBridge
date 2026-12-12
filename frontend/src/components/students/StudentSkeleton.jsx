import Skeleton from "../ui/Skeleton";

export default function StudentSkeleton() {
    return (
        <div
            aria-hidden="true"
            className="card-surface overflow-hidden"
        >
            <Skeleton className="h-20 network-cover w-full rounded-none" />

            <div className="space-y-4 p-5">
                <Skeleton className="-mt-12 size-24 rounded-full border-4 border-surface" />

                <Skeleton className="h-5 w-40 max-w-full" />
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />

                <div className="flex gap-2">
                    <Skeleton className="h-6 w-16" />
                    <Skeleton className="h-6 w-20" />
                    <Skeleton className="h-6 w-14" />
                </div>

                <Skeleton className="h-11 w-full rounded-xl" />
            </div>
        </div>
    );
}