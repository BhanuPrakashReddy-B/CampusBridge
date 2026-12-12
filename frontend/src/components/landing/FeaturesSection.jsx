import { motion } from "framer-motion";
import { LANDING_FEATURES } from "../../constants/landing.constants";
import { cn } from "../../utils/cn";

export default function FeaturesSection() {
    return (
        <section
            id="features"
            className="scroll-mt-24 bg-background bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.12),transparent_65%)] py-20 sm:py-28"
        >
            <div className="page-container">

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="mx-auto mb-12 max-w-2xl text-center"
                >
                    <span className="text-sm font-bold uppercase tracking-widest text-primary-text">
                        Platform Features
                    </span>

                    <h2 className="mt-4 text-3xl font-extrabold sm:text-5xl">
                        Everything you need to grow.
                    </h2>

                    <p className="mt-5 leading-relaxed text-secondary">
                        One platform bringing student networking,
                        placement preparation, knowledge sharing
                        and artificial intelligence together.
                    </p>
                </motion.div>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {LANDING_FEATURES.map((feature, index) => {
                        const Icon = feature.icon;

                        return (
                            <motion.article
                                key={feature.title}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, amount: 0.15 }}
                                whileHover={{ y: -5 }}
                                transition={{
                                    duration: 0.3,
                                    delay: (index % 3) * 0.07
                                }}
                                className={cn(
                                    "relative isolate overflow-hidden rounded-3xl bg-linear-to-br p-7 text-white shadow-lg sm:p-8",
                                    feature.gradient,
                                    feature.featured && "lg:col-span-2"
                                )}
                            >
                                <div
                                    aria-hidden="true"
                                    className="absolute -right-12 -top-12 size-48 rounded-full bg-white/10 blur-2xl"
                                />

                                <div className="mb-7 inline-flex rounded-2xl border border-white/15 bg-white/10 p-4">
                                    <Icon
                                        size={30}
                                        className={feature.accent}
                                    />
                                </div>

                                <h3 className="text-xl font-bold sm:text-2xl">
                                    {feature.title}
                                </h3>

                                <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/75">
                                    {feature.description}
                                </p>
                            </motion.article>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}