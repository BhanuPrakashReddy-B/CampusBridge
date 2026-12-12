import PageBanner from "../../components/common/PageBanner";
import { Settings as BannerIcon } from "lucide-react";
import {
    Shield,
    Palette,
    MessageCircle,
    UserRound
} from "lucide-react";

import { Link } from "react-router-dom";

import {
    useMyProfile,
    useUpdatePrivacy
} from "../../hooks/useStudents";

import { ROUTES } from "../../constants/route.constants";
import { getErrorMessage } from "../../utils/apiError";

import Card from "../../components/ui/Card";
import ThemeToggle from "../../components/ui/ThemeToggle";
import Spinner from "../../components/ui/Spinner";
import ErrorState from "../../components/common/ErrorState";

export default function SettingsPage() {
    const privacyMutation = useUpdatePrivacy();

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
                title="Unable to load settings"
                message={getErrorMessage(error)}
                onRetry={refetch}
            />
        );
    }

    const allowRequests = Boolean(
        student.allowMessageRequests
    );

    const handlePrivacyChange = () => {
        privacyMutation.mutate({
            allowMessageRequests: !allowRequests
        });
    };

    return (
        <section className="feature-page feature-settings mx-auto max-w-4xl space-y-6 animate-fade-in">
            <PageBanner title="Settings" description="Manage your account, appearance and privacy." theme="settings" icon={BannerIcon} />

            {/* ACCOUNT */}

            <Card className="feature-panel space-y-5 p-5 sm:p-6">
                <div className="flex items-center gap-3">
                    <UserRound className="text-primary-text" />

                    <h2 className="text-lg font-bold">
                        Account
                    </h2>
                </div>

                <div className="rounded-xl bg-surface-secondary p-4">
                    <p className="font-semibold">
                        {student.name}
                    </p>

                    <p className="mt-1 text-sm text-muted">
                        {student.email ?? `@${student.username}`}
                    </p>

                    <Link
                        to={ROUTES.EDIT_PROFILE}
                        className="mt-4 feature-banner-link"
                    >
                        Edit account information
                    </Link>
                </div>
            </Card>

            {/* APPEARANCE */}

            <Card className="feature-panel space-y-5 p-5 sm:p-6">
                <div className="flex items-center gap-3">
                    <Palette className="text-primary-text" />

                    <h2 className="text-lg font-bold">
                        Appearance
                    </h2>
                </div>

                <p className="text-sm text-secondary">
                    Choose how CampusBridge looks on your device.
                </p>

                <ThemeToggle />
            </Card>

            {/* PRIVACY */}

            <Card className="feature-panel space-y-5 p-5 sm:p-6">
                <div className="flex items-center gap-3">
                    <Shield className="text-primary-text" />

                    <h2 className="text-lg font-bold">
                        Privacy
                    </h2>
                </div>

                <div className="flex items-center gap-4 rounded-xl border border-border p-4">
                    <MessageCircle
                        size={23}
                        className="shrink-0 text-primary-text"
                    />

                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">
                            Allow Message Requests
                        </p>

                        <p className="mt-1 text-xs leading-5 text-muted">
                            Allow other students to send you
                            new private message requests.
                        </p>
                    </div>

                    <button
                        type="button"
                        role="switch"
                        aria-label="Allow message requests"
                        aria-checked={allowRequests}
                        disabled={privacyMutation.isPending}
                        onClick={handlePrivacyChange}
                        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60 ${
                            allowRequests
                                ? "bg-primary"
                                : "bg-slate-500"
                        }`}
                    >
                        <span
                            className={`absolute left-1 top-1 size-5 rounded-full bg-white shadow transition-transform ${
                                allowRequests
                                    ? "translate-x-5"
                                    : "translate-x-0"
                            }`}
                        />
                    </button>
                </div>
            </Card>
        </section>
    );
}