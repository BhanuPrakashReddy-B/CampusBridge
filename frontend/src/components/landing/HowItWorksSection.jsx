import { motion } from "framer-motion";
import { HOW_IT_WORKS } from "../../constants/landing.constants";
import { cn } from "../../utils/cn";

export default function HowItWorksSection() {
    return (
        <section
            id="how-it-works"
            className="scroll-mt-24 border-y border-border bg-surface-secondary bg-[radial-gradient(ellipse_at_top_left,rgba(14,165,233,0.12),transparent_65%)] py-20 sm:py-28"
        >
            <div className="page-container">

                <div className="mx-auto mb-14 max-w-2xl text-center">
                    <span className="text-sm font-bold uppercase tracking-widest text-primary-text">
                        How It Works
                    </span>

                    <h2 className="mt-4 text-3xl font-extrabold sm:text-5xl">
                        Four steps to a better future.
                    </h2>

                    <p className="mt-5 text-secondary">
                        Start building your campus network and
                        preparing for your career.
                    </p>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {HOW_IT_WORKS.map((step, index) => {
                        const Icon = step.icon;

                        return (
                            <motion.article
                                key={step.number}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{
                                    duration: 0.35,
                                    delay: index * 0.08
                                }}
                                className="relative rounded-3xl border border-border bg-surface p-7 shadow-lg transition-shadow hover:shadow-xl"
                            >
                                <span className="absolute right-5 top-4 text-4xl font-extrabold text-muted/25">
                                    {step.number}
                                </span>

                                <div
                                    className={cn(
                                        "mb-6 inline-flex rounded-2xl p-4 text-white",
                                        step.color
                                    )}
                                >
                                    <Icon size={30} />
                                </div>

                                <h3 className="text-2xl font-bold">
                                    {step.title}
                                </h3>

                                <p className="mt-3 text-sm leading-relaxed text-secondary">
                                    {step.description}
                                </p>
                            </motion.article>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}