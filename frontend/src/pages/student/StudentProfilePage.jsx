import {
    useParams,
    useNavigate,
    Navigate
} from "react-router-dom";

import { ArrowLeft } from "lucide-react";

import { useAuth } from "../../hooks/useAuth";
import { useStudentProfile } from "../../hooks/useStudents";
import { ROUTES } from "../../constants/route.constants";

import { getErrorMessage } from "../../utils/apiError";

import ProfileHeader from "../../components/students/ProfileHeader";
import ProfileInformation from "../../components/students/ProfileInformation";

import Spinner from "../../components/ui/Spinner";
import Button from "../../components/ui/Button";
import ErrorState from "../../components/common/ErrorState";

export default function StudentProfilePage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();

    const {
        data: student,
        isPending,
        isError,
        error,
        refetch
    } = useStudentProfile(id);

    const currentUserId = user?._id ?? user?.id;

    if (String(id) === String(currentUserId)) {
        return (
            <Navigate
                to={ROUTES.PROFILE}
                replace
            />
        );
    }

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
                title="Unable to load profile"
                message={getErrorMessage(error)}
                onRetry={refetch}
            />
        );
    }

    return (
        <section className="feature-page feature-profile mx-auto max-w-5xl space-y-5 animate-fade-in">
            <Button
                variant="ghost"
                leftIcon={<ArrowLeft size={18} />}
                onClick={() => navigate(ROUTES.STUDENTS)}
            >
                Discover Students
            </Button>

            <ProfileHeader student={student} />

            <ProfileInformation student={student} />
        </section>
    );
}