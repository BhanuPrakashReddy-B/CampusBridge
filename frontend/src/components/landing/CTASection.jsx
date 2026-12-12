import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, GraduationCap } from "lucide-react";
import { ROUTES } from "../../constants/route.constants";

export default function CTASection() {
    return (
        <section className="bg-background pb-20 sm:pb-28">
            <div className="page-container">

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="relative isolate overflow-hidden rounded-3xl bg-linear-to-br from-indigo-950 via-violet-800 to-fuchsia-700 px-6 py-16 text-center text-white sm:px-12 sm:py-20"
                >
                    <div
                        aria-hidden="true"
                        className="absolute -right-20 -top-20 size-72 rounded-full bg-violet-400/20 blur-3xl"
                    />

                    <div className="mx-auto mb-6 inline-flex rounded-2xl border border-white/20 bg-white/10 p-4">
                        <GraduationCap size={40} />
                    </div>

                    <h2 className="mx-auto max-w-3xl text-3xl font-extrabold sm:text-5xl">
                        Your next opportunity starts here.
                    </h2>

                    <p className="mx-auto mt-5 max-w-xl leading-relaxed text-indigo-200">
                        Join CampusBridge and take the next step
                        towards building meaningful connections
                        and a stronger career.
                    </p>

                    <div className="mt-8 flex flex-col justify-center gap-4 sm:flex-row">
                        <Link
                            to={ROUTES.REGISTER}
                            className="inline-flex items-center justify-center gap-3 rounded-xl bg-white px-7 py-4 font-bold text-indigo-950 transition-all hover:-translate-y-0.5 hover:bg-indigo-100"
                        >
                            Join CampusBridge
                            <ArrowRight size={20} />
                        </Link>

                        <Link
                            to={ROUTES.LOGIN}
                            className="inline-flex items-center justify-center rounded-xl border border-white/30 px-7 py-4 font-semibold transition-colors hover:bg-white/10"
                        >
                            Already a Member?
                        </Link>
                    </div>

                    <p className="mt-8 text-sm font-medium tracking-wider text-indigo-200">
                        Connect. Learn. Grow.
                    </p>
                </motion.div>
            </div>
        </section>
    );
}