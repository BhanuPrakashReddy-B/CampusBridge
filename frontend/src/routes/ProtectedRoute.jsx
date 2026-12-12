import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { ROUTES } from "../constants/route.constants";
import { getErrorMessage } from "../utils/apiError";
import PageLoader from "../components/common/PageLoader";
import ErrorState from "../components/common/ErrorState";

export default function ProtectedRoute() {
    const {
        isAuthenticated,
        isLoading,
        sessionError,
        retrySession
    } = useAuth();

    const location = useLocation();

    if (isLoading) {
        return <PageLoader message="Restoring your session..." />;
    }

    if (sessionError) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background">
                <ErrorState
                    title="Unable to restore session"
                    message={getErrorMessage(sessionError)}
                    onRetry={async () => {
                        try {
                            await retrySession();
                        } catch {
                            // Session error is managed by AuthProvider.
                        }
                    }}
                />
            </div>
        );
    }

    if (!isAuthenticated) {
        return (
            <Navigate
                to={ROUTES.LOGIN}
                state={{ from: location }}
                replace
            />
        );
    }

    return <Outlet />;
}