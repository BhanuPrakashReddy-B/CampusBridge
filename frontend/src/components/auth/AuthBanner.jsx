import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
    GraduationCap,
    BriefcaseBusiness,
    Users,
    Sparkles,
    MessagesSquare
} from "lucide-react";

import { ROUTES } from "../../constants/route.constants";

const features = [
    {
        icon: BriefcaseBusiness,
        title: "Learn from real experiences",
        description: "Explore placement and internship journeys.",
        color: "bg-emerald-700"
    },
    {
        icon: Users,
        title: "Build your student network",
        description: "Connect with seniors and fellow students.",
        color: "bg-teal-700"
    },
    {
        icon: MessagesSquare,
        title: "Share knowledge",
        description: "Ask questions and learn together.",
        color: "bg-blue-700"
    },
    {
        icon: Sparkles,
        title: "Prepare with AI",
        description: "Improve your resume and career readiness.",
        color: "bg-violet-700"
    }
];

export default function AuthBanner() {
    return (
        <aside className="relative isolate hidden min-h-screen overflow-hidden bg-linear-to-br from-[#10102b] via-[#312e81] to-[#701a75] text-white lg:flex lg:flex-col">

            <div
                aria-hidden="true"
                className="absolute -right-32 -top-32 size-96 rounded-full bg-fuchsia-500/30 blur-[100px]"
            />

            <div
                aria-hidden="true"
                className="absolute -bottom-32 -left-32 size-96 rounded-full bg-cyan-500/25 blur-[100px]"
            />

            <div className="relative flex min-h-screen flex-col px-10 py-10 xl:px-16">
                <Link
                    to={ROUTES.LANDING}
                    className="flex items-center gap-3"
                >
                    <div className="rounded-2xl border border-white/15 bg-white/10 p-3">
                        <GraduationCap
                            size={32}
                            className="text-indigo-200"
                        />
                    </div>

                    <span className="text-2xl font-bold">
                        CampusBridge
                    </span>
                </Link>

                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4 }}
                    className="flex flex-1 flex-col justify-center py-12"
                >
                    <p className="mb-5 text-sm font-semibold uppercase tracking-widest text-indigo-300">
                        Your journey starts here
                    </p>

                    <h1 className="text-4xl font-extrabold leading-tight xl:text-5xl">
                        Your campus.
                        <br />
                        Your connections.
                        <br />

                        <span className="bg-linear-to-r from-indigo-300 to-cyan-300 bg-clip-text text-transparent">
                            Your future.
                        </span>
                    </h1>

                    <p className="mt-6 max-w-md leading-relaxed text-indigo-100/70">
                        A community where students connect, share
                        experiences and prepare for their careers
                        together.
                    </p>

                    <div className="mt-10 space-y-4">
                        {features.map((feature, index) => {
                            const Icon = feature.icon;

                            return (
                                <motion.div
                                    key={feature.title}
                                    initial={{ opacity: 0, y: 12 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{
                                        duration: 0.3,
                                        delay: index * 0.08
                                    }}
                                    className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/10 p-4 shadow-lg transition-colors hover:bg-white/10"
                                >
                                    <div className={`shrink-0 rounded-xl p-3 ${feature.color}`}>
                                        <Icon size={23} />
                                    </div>

                                    <div>
                                        <h2 className="text-sm font-semibold">
                                            {feature.title}
                                        </h2>

                                        <p className="mt-1 text-xs leading-relaxed text-indigo-200/70">
                                            {feature.description}
                                        </p>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                </motion.div>

                <div className="flex items-center justify-between border-t border-white/10 pt-6 text-xs text-indigo-300">
                    <span>Connect. Learn. Grow.</span>
                    <span>© {new Date().getFullYear()} CampusBridge</span>
                </div>
            </div>
        </aside>
    );
}