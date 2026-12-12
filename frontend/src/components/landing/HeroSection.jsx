import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
    ArrowRight,
    ArrowDown,
    GraduationCap,
    BriefcaseBusiness,
    Sparkles,
    FileCheck,
    Users,
    CheckCircle2,
    MessagesSquare
} from "lucide-react";

import { ROUTES } from "../../constants/route.constants";

export default function HeroSection() {
    return (
        <section className="relative isolate overflow-hidden bg-linear-to-br from-[#10102b] via-[#312e81] to-[#581c87] text-white">

            {/* BACKGROUND DECORATION */}

            <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-32 -top-32 size-125 rounded-full bg-violet-600/25 blur-[120px]"
            />

            <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-48 -left-32 size-125 rounded-full bg-blue-600/20 blur-[120px]"
            />

            <div className="page-container relative grid min-w-0 grid-cols-1 items-center gap-14 py-20 sm:py-28 lg:grid-cols-2 lg:py-32">

                {/* HERO CONTENT */}

                <motion.div
                    initial={{ opacity: 0, x: -25 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6 }}
                >
                    <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-400/10 px-4 py-2 text-xs font-semibold text-indigo-200 sm:text-sm">
                        <GraduationCap size={17} />
                        Built for students. Designed for growth.
                    </div>

                    <h1 className="text-4xl font-extrabold leading-[1.15] tracking-tight sm:text-5xl xl:text-7xl">
                        Bridge the gap between{" "}

                        <span className="bg-linear-to-r from-indigo-300 via-violet-300 to-cyan-300 bg-clip-text text-transparent">
                            campus and career.
                        </span>
                    </h1>

                    <p className="mt-7 max-w-xl text-base leading-relaxed text-indigo-100/75 sm:text-lg">
                        Connect with seniors, discover real interview
                        experiences, exchange knowledge and prepare
                        for your next opportunity with AI-powered tools.
                    </p>

                    <div className="mt-9 flex flex-col gap-4 sm:flex-row">
                        <Link
                            to={ROUTES.REGISTER}
                            className="group inline-flex items-center justify-center gap-3 rounded-xl bg-linear-to-r from-indigo-500 to-fuchsia-600 px-7 py-4 font-semibold shadow-lg shadow-indigo-950/30 transition-all hover:-translate-y-0.5 hover:bg-indigo-400"
                        >
                            Get Started

                            <ArrowRight
                                size={20}
                                className="transition-transform group-hover:translate-x-1"
                            />
                        </Link>

                        <a
                            href="#features"
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-300/30 bg-white/5 px-7 py-4 font-semibold transition-colors hover:bg-white/10"
                        >
                            Explore Features
                            <ArrowDown size={18} />
                        </a>
                    </div>

                    <div className="mt-8 flex flex-wrap gap-x-5 gap-y-3 text-xs text-indigo-200 sm:text-sm">
                        {[
                            "Student Community",
                            "Career Guidance",
                            "AI-Powered Learning"
                        ].map((item) => (
                            <span
                                key={item}
                                className="flex items-center gap-2"
                            >
                                <CheckCircle2
                                    size={16}
                                    className="text-emerald-400"
                                />

                                {item}
                            </span>
                        ))}
                    </div>
                </motion.div>

                {/* PRODUCT PREVIEW */}

                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7, delay: 0.15 }}
                    className="relative mx-auto w-full max-w-xl"
                >
                    <div className="rounded-3xl border border-white/15 bg-white/10 p-4 shadow-2xl backdrop-blur-xl sm:p-6">

                        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <GraduationCap
                                    size={25}
                                    className="text-indigo-300"
                                />

                                <span className="font-bold">
                                    CampusBridge
                                </span>
                            </div>

                            <span className="rounded-full bg-indigo-400/15 px-3 py-1 text-xs text-indigo-200">
                                Platform Preview
                            </span>
                        </div>

                        <motion.div
                            whileHover={{ y: -4 }}
                            className="rounded-2xl bg-linear-to-br from-emerald-950 to-emerald-700 p-5 sm:p-6"
                        >
                            <BriefcaseBusiness
                                size={30}
                                className="mb-4 text-emerald-200"
                            />

                            <h2 className="text-xl font-bold">
                                Interview Experiences
                            </h2>

                            <p className="mt-2 text-sm text-emerald-100/80">
                                Discover interview rounds, preparation
                                tips and placement journeys.
                            </p>

                            <div className="mt-5 flex flex-wrap gap-2">
                                {[
                                    "Internships",
                                    "Placements",
                                    "Preparation"
                                ].map((item) => (
                                    <span
                                        key={item}
                                        className="rounded-full bg-white/10 px-3 py-1 text-xs"
                                    >
                                        {item}
                                    </span>
                                ))}
                            </div>
                        </motion.div>

                        <div className="mt-4 grid grid-cols-1 gap-4 min-[400px]:grid-cols-2">
                            <motion.div
                                whileHover={{ y: -4 }}
                                className="rounded-2xl bg-linear-to-br from-violet-950 to-violet-700 p-5"
                            >
                                <Sparkles
                                    size={28}
                                    className="mb-4 text-violet-200"
                                />

                                <h3 className="font-bold">
                                    AI Assistant
                                </h3>

                                <p className="mt-2 text-xs leading-relaxed text-violet-100/80">
                                    Intelligent answers and career guidance.
                                </p>
                            </motion.div>

                            <motion.div
                                whileHover={{ y: -4 }}
                                className="rounded-2xl bg-linear-to-br from-rose-950 to-rose-700 p-5"
                            >
                                <FileCheck
                                    size={28}
                                    className="mb-4 text-rose-200"
                                />

                                <h3 className="font-bold">
                                    Resume Analyzer
                                </h3>

                                <p className="mt-2 text-xs leading-relaxed text-rose-100/80">
                                    Discover strengths and skill gaps.
                                </p>
                            </motion.div>
                        </div>

                        <div className="mt-4 grid grid-cols-1 gap-4 min-[400px]:grid-cols-2">
                            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                                <Users
                                    size={24}
                                    className="shrink-0 text-teal-300"
                                />

                                <span className="text-sm font-medium">
                                    Student Network
                                </span>
                            </div>

                            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                                <MessagesSquare
                                    size={24}
                                    className="shrink-0 text-blue-300"
                                />

                                <span className="text-sm font-medium">
                                    Community Q&A
                                </span>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </div>
        </section>
    );
}