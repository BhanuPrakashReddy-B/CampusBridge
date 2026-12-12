import { motion } from "framer-motion";
import {
    GraduationCap,
    BookOpen,
    MessageCircle,
    Users,
    HeartHandshake
} from "lucide-react";

export default function CommunitySection() {
    return (
        <section
            id="about"
            className="scroll-mt-24 bg-background bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.12),transparent_70%)] py-20 sm:py-28"
        >
            <div className="page-container grid items-center gap-12 lg:grid-cols-2">

                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                >
                    <span className="text-sm font-bold uppercase tracking-widest text-primary-text">
                        About CampusBridge
                    </span>

                    <h2 className="mt-4 text-3xl font-extrabold leading-tight sm:text-5xl">
                        Knowledge grows when we share it.
                    </h2>

                    <p className="mt-6 leading-relaxed text-secondary">
                        CampusBridge is designed to bridge the
                        communication gap between seniors and juniors
                        by creating a dedicated space for mentorship,
                        placement preparation and student collaboration.
                    </p>

                    <p className="mt-4 leading-relaxed text-secondary">
                        Instead of searching through scattered resources,
                        students can discover interview experiences,
                        ask questions, connect with peers and access
                        AI-powered career tools in one place.
                    </p>

                    <div className="mt-8 space-y-4">
                        {[
                            {
                                icon: HeartHandshake,
                                text: "Meaningful student-to-student mentorship"
                            },
                            {
                                icon: BookOpen,
                                text: "Knowledge shared through real experiences"
                            },
                            {
                                icon: Users,
                                text: "A collaborative campus community"
                            }
                        ].map((item) => {
                            const Icon = item.icon;

                            return (
                                <div
                                    key={item.text}
                                    className="flex items-center gap-3"
                                >
                                    <div className="rounded-xl bg-primary-soft p-3 text-primary-text">
                                        <Icon size={21} />
                                    </div>

                                    <span className="text-sm font-medium">
                                        {item.text}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    className="space-y-4 rounded-3xl bg-linear-to-br from-[#064e3b] to-[#155e75] p-6 text-white shadow-xl sm:p-9"
                >
                    <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/10 p-5">
                        <div className="rounded-2xl bg-emerald-600 p-4">
                            <GraduationCap size={30} />
                        </div>

                        <div>
                            <h3 className="font-bold">
                                Seniors
                            </h3>

                            <p className="mt-1 text-sm text-indigo-200">
                                Share interview experiences,
                                insights and guidance.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col items-center gap-2 py-3">
                        <div className="h-7 w-px bg-indigo-300/50" />

                        <div className="rounded-full border border-indigo-300/30 bg-indigo-500 p-4">
                            <MessageCircle size={27} />
                        </div>

                        <span className="text-xs font-medium text-indigo-200">
                            Knowledge & Mentorship
                        </span>

                        <div className="h-7 w-px bg-indigo-300/50" />
                    </div>

                    <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/10 p-5">
                        <div className="rounded-2xl bg-blue-600 p-4">
                            <Users size={30} />
                        </div>

                        <div>
                            <h3 className="font-bold">
                                Juniors
                            </h3>

                            <p className="mt-1 text-sm text-indigo-200">
                                Ask questions, learn and
                                prepare for opportunities.
                            </p>
                        </div>
                    </div>
                </motion.div>
            </div>
        </section>
    );
}