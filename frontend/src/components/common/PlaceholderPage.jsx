import { motion } from "framer-motion";
import { Construction } from "lucide-react";
import Card from "../ui/Card";

export default function PlaceholderPage({
    title,
    description,
    icon: Icon = Construction
}) {
    return (
        <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
        >
            <div className="mb-6">
                <h1 className="text-2xl font-bold sm:text-3xl">
                    {title}
                </h1>

                <p className="mt-2 text-sm text-secondary">
                    {description}
                </p>
            </div>

            <Card className="flex min-h-72 flex-col items-center justify-center p-8 text-center">

                <div className="gradient-brand mb-5 rounded-2xl p-5 text-white">
                    <Icon size={36} />
                </div>

                <h2 className="text-xl font-semibold">
                    Coming Soon
                </h2>

                <p className="mt-2 max-w-sm text-sm text-secondary">
                    This page will be implemented in an upcoming
                    development phase.
                </p>
            </Card>
        </motion.section>
    );
}