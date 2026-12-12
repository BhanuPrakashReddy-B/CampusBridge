import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { ROUTES } from "../constants/route.constants";

export default function AdminRoute() {
    const { isAdmin } = useAuth();

    if (!isAdmin) {
        return <Navigate to={ROUTES.FORBIDDEN} replace />;
    }

    return <Outlet />;
}