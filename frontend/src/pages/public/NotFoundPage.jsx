import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { House, Compass } from "lucide-react";

import { useAuth } from "../../hooks/useAuth";
import { ROUTES } from "../../constants/route.constants";

export default function NotFoundPage() {
    const { isAuthenticated } = useAuth();

    return (
        <main className="flex min-h-screen items-center justify-center bg-background bg-[radial-gradient(ellipse_at_center,rgba(139,92,246,0.15),transparent_65%)] px-4 text-center">

            <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-lg rounded-3xl border border-border bg-surface p-8 shadow-xl sm:p-12"
            >
                <div className="gradient-brand mx-auto mb-6 flex size-24 items-center justify-center rounded-3xl text-white">
                    <Compass size={48} />
                </div>

                <h1 className="text-8xl font-extrabold text-primary-text">
                    404
                </h1>

                <h2 className="mt-4 text-2xl font-bold">
                    Page Not Found
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-secondary">
                    The page you are looking for does not exist
                    or may have been moved.
                </p>

                <Link
                    to={isAuthenticated ? ROUTES.HOME : ROUTES.LANDING}
                    className="mt-8 inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-hover"
                >
                    <House size={18} />
                    Back to Home
                </Link>
            </motion.div>
        </main>
    );
}