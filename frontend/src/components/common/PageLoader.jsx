import { motion } from "framer-motion";
import { GraduationCap } from "lucide-react";
import Spinner from "../ui/Spinner";

export default function PageLoader({
    message = "Loading CampusBridge..."
}) {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">

            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="gradient-brand mb-6 rounded-3xl p-5 text-white shadow-lg"
            >
                <GraduationCap size={48} />
            </motion.div>

            <h1 className="mb-2 text-2xl font-bold">
                CampusBridge
            </h1>

            <p className="mb-6 text-sm text-secondary">
                Connect. Learn. Grow.
            </p>

            <Spinner size="lg" />

            <p className="mt-4 text-sm text-muted">
                {message}
            </p>
        </div>
    );
}