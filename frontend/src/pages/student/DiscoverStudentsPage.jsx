import PageBanner from "../../components/common/PageBanner";
import { Users as BannerIcon } from "lucide-react";
import { useState } from "react";

import {
    Users,
    ChevronLeft,
    ChevronRight
} from "lucide-react";

import { useStudents } from "../../hooks/useStudents";

import {
    DEFAULT_STUDENT_FILTERS
} from "../../constants/student.constants";

import { getErrorMessage } from "../../utils/apiError";

import StudentCard from "../../components/students/StudentCard";
import StudentFilters from "../../components/students/StudentFilters";
import StudentSkeleton from "../../components/students/StudentSkeleton";

import Button from "../../components/ui/Button";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";

export default function DiscoverStudentsPage() {
    const [filters, setFilters] = useState(
        DEFAULT_STUDENT_FILTERS
    );

    const [page, setPage] = useState(1);

    const {
        data,
        isPending,
        isError,
        error,
        refetch
    } = useStudents(filters, page);

    const handleFilters = (values) => {
        const cleanedFilters = Object.fromEntries(
            Object.entries(values).map(([key, value]) => [
                key,
                typeof value === "string"
                    ? value.trim()
                    : value
            ])
        );

        setFilters(cleanedFilters);
        setPage(1);
    };

    return (
        <section className="feature-page feature-network mx-auto max-w-7xl animate-fade-in space-y-6">
            <PageBanner title="Discover Students" description="Find seniors, explore profiles and build your professional network." theme="network" icon={BannerIcon} />

            <StudentFilters onApply={handleFilters} />

            {isPending ? (
                <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {Array.from({ length: 6 }, (_, index) => (
                        <StudentSkeleton key={index} />
                    ))}
                </div>
            ) : isError ? (
                <ErrorState
                    title="Unable to load students"
                    message={getErrorMessage(error)}
                    onRetry={refetch}
                />
            ) : data.students.length === 0 ? (
                <EmptyState
                    icon={Users}
                    title="No students found"
                    description="Try searching with different filters."
                    actionLabel={page > 1 ? "Previous page" : undefined}
                    onAction={() => setPage((previous) => Math.max(1, previous - 1))}
                />
            ) : (
                <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-semibold">
                            Student Network
                        </h2>

                        {data.total !== null && (
                            <span className="text-sm text-muted">
                                {data.total} students found
                            </span>
                        )}
                    </div>

                    <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {data.students.map((student) => (
                            <StudentCard
                                key={student._id}
                                student={student}
                            />
                        ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2 py-5">
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={page === 1}
                            onClick={() => setPage(page - 1)}
                            leftIcon={<ChevronLeft size={17} />}
                        >
                            Previous
                        </Button>

                        <span className="text-sm font-medium">
                            Page {page}
                        </span>

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={!data.hasMore}
                            onClick={() => setPage(page + 1)}
                            rightIcon={<ChevronRight size={17} />}
                        >
                            Next
                        </Button>
                    </div>
                </>
            )}
        </section>
    );
}