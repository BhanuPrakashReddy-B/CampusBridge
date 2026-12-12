import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ShieldAlert, ArrowLeft } from "lucide-react";

import { useAuth } from "../../hooks/useAuth";
import { ROUTES } from "../../constants/route.constants";

export default function ForbiddenPage() {
    const { isAuthenticated } = useAuth();

    return (
        <main className="flex min-h-screen items-center justify-center bg-background bg-[radial-gradient(ellipse_at_center,rgba(139,92,246,0.15),transparent_65%)] px-4 text-center">

            <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-lg rounded-3xl border border-border bg-surface p-8 shadow-xl sm:p-12"
            >
                <div className="mx-auto mb-6 flex size-24 items-center justify-center rounded-3xl bg-danger-soft text-danger">
                    <ShieldAlert size={48} />
                </div>

                <h1 className="text-8xl font-extrabold text-danger">
                    403
                </h1>

                <h2 className="mt-4 text-2xl font-bold">
                    Access Denied
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-secondary">
                    You do not have permission to access this page.
                    Please contact an administrator if you believe
                    this is a mistake.
                </p>

                <Link
                    to={isAuthenticated ? ROUTES.HOME : ROUTES.LOGIN}
                    className="mt-8 inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-hover"
                >
                    <ArrowLeft size={18} />
                    Go Back
                </Link>
            </motion.div>
        </main>
    );
}