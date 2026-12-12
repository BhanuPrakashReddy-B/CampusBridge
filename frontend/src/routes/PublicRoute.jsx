import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { ROUTES } from "../constants/route.constants";
import { getRedirectPath } from "../utils/authValidation";
import PageLoader from "../components/common/PageLoader";

export default function PublicRoute() {
    const { isAuthenticated, isLoading } = useAuth();
    const location = useLocation();

    if (isLoading) {
        return <PageLoader message="Checking your session..." />;
    }

    if (isAuthenticated) {
        return <Navigate to={getRedirectPath(location.state?.from, ROUTES.HOME)} replace />;
    }

    return <Outlet />;
}