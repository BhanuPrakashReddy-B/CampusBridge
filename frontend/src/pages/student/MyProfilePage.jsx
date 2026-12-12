import { useMyProfile } from "../../hooks/useStudents";
import { getErrorMessage } from "../../utils/apiError";

import ProfileHeader from "../../components/students/ProfileHeader";
import ProfileInformation from "../../components/students/ProfileInformation";

import Spinner from "../../components/ui/Spinner";
import ErrorState from "../../components/common/ErrorState";

export default function MyProfilePage() {
    const {
        data: student,
        isPending,
        isError,
        error,
        refetch
    } = useMyProfile();

    if (isPending) {
        return (
            <div className="flex min-h-96 items-center justify-center">
                <Spinner size="lg" />
            </div>
        );
    }

    if (isError) {
        return (
            <ErrorState
                title="Unable to load your profile"
                message={getErrorMessage(error)}
                onRetry={refetch}
            />
        );
    }

    return (
        <section className="feature-page feature-profile mx-auto max-w-5xl space-y-5 animate-fade-in">
            <ProfileHeader
                student={student}
                isOwnProfile
            />

            <ProfileInformation student={student} />
        </section>
    );
}