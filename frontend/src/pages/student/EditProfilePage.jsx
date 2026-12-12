import PageBanner from "../../components/common/PageBanner";
import { Pencil as BannerIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { useMyProfile } from "../../hooks/useStudents";
import { ROUTES } from "../../constants/route.constants";
import { getErrorMessage } from "../../utils/apiError";

import ProfileForm from "../../components/students/ProfileForm";
import AvatarUpload from "../../components/students/AvatarUpload";

import Button from "../../components/ui/Button";
import Spinner from "../../components/ui/Spinner";
import ErrorState from "../../components/common/ErrorState";

export default function EditProfilePage() {
    const navigate = useNavigate();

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
                title="Unable to load profile"
                message={getErrorMessage(error)}
                onRetry={refetch}
            />
        );
    }

    return (
        <section className="feature-page feature-profile-edit mx-auto max-w-4xl space-y-6 animate-fade-in">
            <Button
                variant="ghost"
                leftIcon={<ArrowLeft size={18} />}
                onClick={() => navigate(ROUTES.PROFILE)}
            >
                Back to Profile
            </Button>

            <PageBanner title="Edit Profile" description="Keep your academic and professional information up to date." theme="profile-edit" icon={BannerIcon} />

            <AvatarUpload student={student} />

            <ProfileForm
                key={student._id ?? student.id}
                student={student}
            />
        </section>
    );
}