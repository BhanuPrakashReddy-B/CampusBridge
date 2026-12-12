import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
    GraduationCap,
    Menu,
    X,
    ArrowRight
} from "lucide-react";

import { ROUTES } from "../../constants/route.constants";
import ThemeToggle from "../ui/ThemeToggle";

const navigation = [
    { label: "Features", href: "/#features" },
    { label: "How It Works", href: "/#how-it-works" },
    { label: "AI Tools", href: "/#ai-tools" },
    { label: "About", href: "/#about" }
];

export default function LandingNavbar() {
    const [menuOpen, setMenuOpen] = useState(false);

    return (
        <header className="sticky top-0 z-50 border-b border-white/10 bg-linear-to-r from-[#151238] to-[#312e81] text-white shadow-lg">
            <div className="page-container flex min-h-18 items-center justify-between gap-2 sm:gap-4">

                <Link
                    to={ROUTES.LANDING}
                    onClick={() => setMenuOpen(false)}
                    className="flex min-w-0 items-center gap-2 lg:shrink-0"
                >
                    <div className="shrink-0 rounded-xl bg-white/10 p-2 sm:p-2.5">
                        <GraduationCap
                            size={28}
                            className="text-indigo-200"
                        />
                    </div>

                    <span className="truncate text-base font-bold tracking-tight sm:text-xl">
                        CampusBridge
                    </span>
                </Link>

                <nav
                    aria-label="Main navigation"
                    className="hidden items-center gap-7 lg:flex"
                >
                    {navigation.map((item) => (
                        <a
                            key={item.href}
                            href={item.href}
                            className="text-sm font-medium text-indigo-200 transition-colors hover:text-white"
                        >
                            {item.label}
                        </a>
                    ))}
                </nav>

                <div className="flex shrink-0 items-center gap-1 sm:gap-3">
                    <ThemeToggle
                        compact
                        className="text-indigo-100 hover:bg-white/10 hover:text-white"
                    />

                    <Link
                        to={ROUTES.LOGIN}
                        className="hidden rounded-xl px-4 py-2.5 text-sm font-semibold text-indigo-100 hover:bg-white/10 sm:block"
                    >
                        Login
                    </Link>

                    <Link
                        to={ROUTES.REGISTER}
                        className="hidden items-center gap-2 rounded-xl bg-linear-to-r from-indigo-500 to-violet-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-400 lg:flex"
                    >
                        Get Started
                        <ArrowRight size={16} />
                    </Link>

                    <button
                        type="button"
                        aria-label={menuOpen ? "Close menu" : "Open menu"}
                        aria-expanded={menuOpen}
                        aria-controls="landing-mobile-menu"
                        onClick={() => setMenuOpen((previous) => !previous)}
                        className="rounded-xl p-2.5 hover:bg-white/10 lg:hidden"
                    >
                        {menuOpen ? <X size={24} /> : <Menu size={24} />}
                    </button>
                </div>
            </div>

            <AnimatePresence>
                {menuOpen && (
                    <motion.nav
                        id="landing-mobile-menu"
                        aria-label="Mobile navigation"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden border-t border-white/10 lg:hidden"
                    >
                        <div className="space-y-2 px-4 py-5">
                            {navigation.map((item) => (
                                <a
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setMenuOpen(false)}
                                    className="block rounded-xl px-4 py-3 text-sm text-indigo-100 hover:bg-white/10"
                                >
                                    {item.label}
                                </a>
                            ))}

                            <Link
                                to={ROUTES.LOGIN}
                                onClick={() => setMenuOpen(false)}
                                className="block rounded-xl border border-white/20 px-4 py-3 text-center text-sm font-semibold"
                            >
                                Login
                            </Link>

                            <Link
                                to={ROUTES.REGISTER}
                                onClick={() => setMenuOpen(false)}
                                className="block rounded-xl bg-indigo-500 px-4 py-3 text-center text-sm font-semibold"
                            >
                                Get Started
                            </Link>
                        </div>
                    </motion.nav>
                )}
            </AnimatePresence>
        </header>
    );
}