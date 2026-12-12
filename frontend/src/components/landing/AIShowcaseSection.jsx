import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
    Sparkles,
    FileText,
    CheckCircle2,
    ArrowRight,
    BrainCircuit,
    Database,
    MessageSquareText
} from "lucide-react";

import { ROUTES } from "../../constants/route.constants";

const resumeFeatures = [
    "Resume and job description analysis",
    "Semantic similarity matching",
    "Technical skill gap identification",
    "Personalized AI recommendations"
];

const assistantFeatures = [
    "University information retrieval",
    "Interview experience based answers",
    "Source citations and grounded responses",
    "General career and technical guidance"
];

export default function AIShowcaseSection() {
    return (
        <section
            id="ai-tools"
            className="relative isolate scroll-mt-24 overflow-hidden bg-linear-to-br from-[#211044] via-[#3b0764] to-[#1e1b4b] py-20 text-white sm:py-28"
        >
            <div
                aria-hidden="true"
                className="absolute right-0 top-0 size-96 rounded-full bg-violet-600/20 blur-[120px]"
            />

            <div className="page-container relative">

                <div className="mx-auto mb-14 max-w-3xl text-center">
                    <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-400/10 px-4 py-2 text-sm font-semibold text-violet-200">
                        <Sparkles size={17} />
                        Powered by Artificial Intelligence
                    </div>

                    <h2 className="mt-5 text-3xl font-extrabold sm:text-5xl">
                        Smarter preparation.
                        <span className="block text-violet-300">
                            Better opportunities.
                        </span>
                    </h2>

                    <p className="mt-5 leading-relaxed text-indigo-100/70">
                        AI-powered tools designed to support your
                        academic and professional journey.
                    </p>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">

                    {/* RESUME ANALYZER */}

                    <motion.article
                        initial={{ opacity: 0, y: 25 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="rounded-3xl border border-rose-400/20 bg-linear-to-br from-rose-950/80 to-[#24162F] p-7 sm:p-9"
                    >
                        <div className="mb-6 inline-flex rounded-2xl bg-rose-500/20 p-4 text-rose-300">
                            <FileText size={32} />
                        </div>

                        <h3 className="text-2xl font-bold sm:text-3xl">
                            AI Resume Analyzer
                        </h3>

                        <p className="mt-4 text-sm leading-relaxed text-rose-100/70">
                            Understand how your resume aligns with a
                            job description and discover areas where
                            you can improve.
                        </p>

                        <div className="my-7 space-y-4">
                            {resumeFeatures.map((feature) => (
                                <div
                                    key={feature}
                                    className="flex items-center gap-3 text-sm"
                                >
                                    <CheckCircle2
                                        size={19}
                                        className="shrink-0 text-rose-300"
                                    />

                                    {feature}
                                </div>
                            ))}
                        </div>

                        <div className="space-y-3 rounded-2xl border border-white/10 bg-black/20 p-5">
                            <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
                                <FileText
                                    size={22}
                                    className="text-rose-300"
                                />

                                <span className="text-sm">
                                    Resume PDF + Job Description
                                </span>
                            </div>

                            <div className="flex justify-center">
                                <BrainCircuit
                                    size={25}
                                    className="text-rose-300"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                {[
                                    "Semantic Match",
                                    "Skill Analysis",
                                    "Strengths",
                                    "Recommendations"
                                ].map((item) => (
                                    <div
                                        key={item}
                                        className="rounded-xl bg-rose-400/10 p-3 text-center text-xs text-rose-100"
                                    >
                                        {item}
                                    </div>
                                ))}
                            </div>
                        </div>

                        <Link
                            to={ROUTES.RESUME_ANALYZER}
                            className="mt-7 inline-flex items-center gap-2 font-semibold text-rose-300 hover:text-rose-200"
                        >
                            Try Resume Analyzer
                            <ArrowRight size={18} />
                        </Link>
                    </motion.article>

                    {/* RAG CHATBOT */}

                    <motion.article
                        initial={{ opacity: 0, y: 25 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.1 }}
                        className="rounded-3xl border border-violet-400/20 bg-linear-to-br from-violet-950/80 to-[#211B42] p-7 sm:p-9"
                    >
                        <div className="mb-6 inline-flex rounded-2xl bg-violet-500/20 p-4 text-violet-300">
                            <Sparkles size={32} />
                        </div>

                        <h3 className="text-2xl font-bold sm:text-3xl">
                            CampusBridge AI
                        </h3>

                        <p className="mt-4 text-sm leading-relaxed text-violet-100/70">
                            Ask questions about campus, interviews,
                            placements and technical topics using
                            an intelligent AI assistant.
                        </p>

                        <div className="my-7 space-y-4">
                            {assistantFeatures.map((feature) => (
                                <div
                                    key={feature}
                                    className="flex items-center gap-3 text-sm"
                                >
                                    <CheckCircle2
                                        size={19}
                                        className="shrink-0 text-violet-300"
                                    />

                                    {feature}
                                </div>
                            ))}
                        </div>

                        <div className="rounded-2xl border border-white/10 bg-black/20 p-5">

                            <div className="mb-4 flex items-center gap-2 text-xs text-violet-300">
                                <MessageSquareText size={16} />
                                Example Conversation
                            </div>

                            <div className="ml-6 rounded-2xl rounded-tr-sm bg-indigo-600 p-4 text-sm">
                                How should I prepare for a software
                                engineering interview?
                            </div>

                            <div className="mr-6 mt-4 rounded-2xl rounded-tl-sm bg-white/10 p-4 text-sm leading-relaxed text-indigo-100">
                                Start with data structures, algorithms,
                                core computer science concepts and
                                practical projects. Review relevant
                                interview experiences for additional
                                preparation insights.
                            </div>

                            <div className="mt-4 flex items-center gap-2 text-xs text-violet-300">
                                <Database size={15} />
                                Supports knowledge retrieval and citations
                            </div>
                        </div>

                        <Link
                            to={ROUTES.AI_ASSISTANT}
                            className="mt-7 inline-flex items-center gap-2 font-semibold text-violet-300 hover:text-violet-200"
                        >
                            Explore AI Assistant
                            <ArrowRight size={18} />
                        </Link>
                    </motion.article>
                </div>
            </div>
        </section>
    );
}