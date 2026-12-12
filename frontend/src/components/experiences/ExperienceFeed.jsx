import {
    BriefcaseBusiness,
    RefreshCw,
    CheckCircle2
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import { useExperiences } from "../../hooks/useExperiences";
import { useInfiniteScroll } from "../../hooks/useInfiniteScroll";

import { ROUTES } from "../../constants/route.constants";
import { getErrorMessage } from "../../utils/apiError";

import ExperienceCard from "./ExperienceCard";
import ExperienceSkeleton from "./ExperienceSkeleton";

import EmptyState from "../common/EmptyState";
import ErrorState from "../common/ErrorState";
import Button from "../ui/Button";
import Spinner from "../ui/Spinner";

export default function ExperienceFeed() {
    const navigate = useNavigate();

    const {
        data,
        isPending,
        isError,
        error,
        refetch,
        isFetching,
        hasNextPage,
        fetchNextPage,
        isFetchingNextPage,
        isFetchNextPageError
    } = useExperiences();

    const observerRef = useInfiniteScroll({
        hasNextPage,
        isFetchingNextPage,
        fetchNextPage,
        enabled: !isError && !isFetchNextPageError && !isFetching
    });

    // ---------------- COMBINE PAGINATED EXPERIENCES ----------------

    const allExperiences = data?.pages.flatMap(
        (page) => page.experiences
    ) ?? [];

    const experiences = Array.from(
        new Map(
            allExperiences.map((experience) => [
                experience._id,
                experience
            ])
        ).values()
    ).sort(
        (first, second) =>
            new Date(second.createdAt) -
            new Date(first.createdAt)
    );

    // ---------------- INITIAL LOADING ----------------

    if (isPending) {
        return (
            <div
                role="status"
                aria-label="Loading interview experiences"
                className="feature-subpanel space-y-5"
            >
                {[1, 2, 3].map((item) => (
                    <ExperienceSkeleton key={item} />
                ))}
            </div>
        );
    }

    // ---------------- INITIAL ERROR ----------------

    if (isError && !data) {
        return (
            <ErrorState
                title="Unable to load experiences"
                message={getErrorMessage(
                    error,
                    "Something went wrong. Please try again."
                )}
                onRetry={() => refetch()}
            />
        );
    }

    // ---------------- EMPTY FEED ----------------

    if (experiences.length === 0) {
        return (
            <div className="card-surface p-6 sm:p-10">
                <EmptyState
                    icon={BriefcaseBusiness}
                    title="No interview experiences yet"
                    description="Be the first to share your interview journey and help other students prepare."
                    actionLabel="Share an Experience"
                    onAction={() =>
                        navigate(ROUTES.CREATE_EXPERIENCE)
                    }
                />
            </div>
        );
    }

    return (
        <div className="space-y-5">

            {/* REFRESH STATUS */}

            {isFetching && !isFetchingNextPage && (
                <div
                    role="status"
                    className="flex items-center justify-center gap-2 text-xs text-muted"
                >
                    <RefreshCw
                        size={14}
                        className="animate-spin"
                    />

                    Updating experiences...
                </div>
            )}

            {/* EXPERIENCE CARDS */}

            {experiences.map((experience) => (
                <ExperienceCard
                    key={experience._id}
                    experience={experience}
                />
            ))}

            {/* LOAD NEXT PAGE */}

            {hasNextPage && (
                <div
                    ref={observerRef}
                    className="flex flex-col items-center gap-4 py-5"
                >
                    {isFetchingNextPage ? (
                        <>
                            <Spinner size="md" />

                            <p className="text-sm text-muted">
                                Loading more experiences...
                            </p>
                        </>
                    ) : (
                        <>
                            {isFetchNextPageError && (
                                <p
                                    role="alert"
                                    className="text-sm text-danger"
                                >
                                    Unable to load more experiences.
                                </p>
                            )}

                            <Button
                                variant="outline"
                                size="sm"
                                disabled={isFetching}
                                onClick={() => fetchNextPage()}
                            >
                                {isFetchNextPageError
                                    ? "Try Again"
                                    : "Load More Experiences"
                                }
                            </Button>
                        </>
                    )}
                </div>
            )}

            {/* BACKGROUND REFRESH ERROR */}

            {isError && !isFetchNextPageError && (
                <div className="rounded-xl border border-border p-4 text-center">
                    <p className="mb-3 text-sm text-danger">
                        Unable to refresh experiences.
                    </p>

                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => refetch()}
                    >
                        Retry
                    </Button>
                </div>
            )}

            {/* END OF FEED */}

            {!hasNextPage && !isError && (
                <div className="flex flex-col items-center gap-2 py-8 text-center">
                    <div className="rounded-full bg-success-soft p-3">
                        <CheckCircle2
                            size={25}
                            className="text-success"
                        />
                    </div>

                    <p className="text-sm font-semibold">
                        You're all caught up!
                    </p>

                    <p className="text-xs text-muted">
                        Check back later for new interview experiences.
                    </p>
                </div>
            )}
        </div>
    );
}