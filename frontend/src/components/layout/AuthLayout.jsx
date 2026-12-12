import { useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { ArrowLeft, GraduationCap } from "lucide-react";

import { ROUTES } from "../../constants/route.constants";
import AuthBanner from "../auth/AuthBanner";
import ThemeToggle from "../ui/ThemeToggle";

export default function AuthLayout() {
    const { pathname } = useLocation();

    useEffect(() => {
        window.scrollTo({ top: 0, behavior: "instant" });
    }, [pathname]);

    return (
        <div className="min-h-screen bg-background bg-[radial-gradient(ellipse_at_top_right,rgba(139,92,246,0.12),transparent_55%)] text-foreground lg:grid lg:grid-cols-[42%_58%]">

            <div className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:overflow-y-auto">
                <AuthBanner />
            </div>

            <div className="flex min-h-screen min-w-0 flex-col">

                <header className="flex items-center justify-between gap-2 px-3 py-5 sm:px-8">

                    <Link
                        to={ROUTES.LANDING}
                        className="flex items-center gap-2 text-sm font-medium text-secondary transition-colors hover:text-primary-text"
                    >
                        <ArrowLeft size={18} />
                        Back to Home
                    </Link>

                    <ThemeToggle compact />
                </header>

                <div className="flex justify-center px-5 pt-5 lg:hidden">
                    <Link
                        to={ROUTES.LANDING}
                        className="flex items-center gap-3"
                    >
                        <div className="gradient-brand rounded-2xl p-3 text-white">
                            <GraduationCap size={30} />
                        </div>

                        <span className="text-2xl font-bold">
                            CampusBridge
                        </span>
                    </Link>
                </div>

                <main className="flex flex-1 items-center justify-center px-3 py-10 sm:px-10 lg:px-12">
                    <Outlet />
                </main>

                <footer className="px-5 py-5 text-center text-xs text-muted">
                    © {new Date().getFullYear()} CampusBridge.
                    Connect. Learn. Grow.
                </footer>
            </div>
        </div>
    );
}