import { Link } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import { ROUTES } from "../../constants/route.constants";

const platformLinks = [
    { label: "Interview Experiences", path: ROUTES.EXPERIENCES },
    { label: "Community Q&A", path: ROUTES.QUESTIONS },
    { label: "Discover Students", path: ROUTES.STUDENTS },
    { label: "Messages", path: ROUTES.MESSAGES }
];

const aiLinks = [
    { label: "Resume Analyzer", path: ROUTES.RESUME_ANALYZER },
    { label: "AI Assistant", path: ROUTES.AI_ASSISTANT }
];

export default function LandingFooter() {
    return (
        <footer className="bg-linear-to-br from-[#100e2b] to-[#312e81] text-white">
            <div className="page-container py-14">

                <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">

                    <div>
                        <Link
                            to={ROUTES.LANDING}
                            className="flex items-center gap-3"
                        >
                            <div className="rounded-xl bg-indigo-500/20 p-3">
                                <GraduationCap
                                    size={28}
                                    className="text-indigo-300"
                                />
                            </div>

                            <span className="text-xl font-bold">
                                CampusBridge
                            </span>
                        </Link>

                        <p className="mt-5 max-w-xs text-sm leading-relaxed text-indigo-200/70">
                            Connecting students, sharing knowledge
                            and empowering careers through technology.
                        </p>

                        <p className="mt-5 text-sm font-semibold text-indigo-300">
                            Connect. Learn. Grow.
                        </p>
                    </div>

                    <div>
                        <h3 className="mb-5 font-bold">
                            Platform
                        </h3>

                        <div className="space-y-3">
                            {platformLinks.map((item) => (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    className="block text-sm text-indigo-200/70 transition-colors hover:text-white"
                                >
                                    {item.label}
                                </Link>
                            ))}
                        </div>
                    </div>

                    <div>
                        <h3 className="mb-5 font-bold">
                            AI Tools
                        </h3>

                        <div className="space-y-3">
                            {aiLinks.map((item) => (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    className="block text-sm text-indigo-200/70 transition-colors hover:text-white"
                                >
                                    {item.label}
                                </Link>
                            ))}
                        </div>
                    </div>

                    <div>
                        <h3 className="mb-5 font-bold">
                            CampusBridge
                        </h3>

                        <div className="space-y-3 text-sm text-indigo-200/70">
                            <a
                                href="/#about"
                                className="block hover:text-white"
                            >
                                About Us
                            </a>

                            <a
                                href="/#features"
                                className="block hover:text-white"
                            >
                                Features
                            </a>

                            <Link
                                to={ROUTES.LOGIN}
                                className="block hover:text-white"
                            >
                                Login
                            </Link>

                            <Link
                                to={ROUTES.REGISTER}
                                className="block hover:text-white"
                            >
                                Create Account
                            </Link>
                        </div>
                    </div>
                </div>

                <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-indigo-200/60 sm:flex-row sm:items-center sm:justify-between">
                    <p>
                        © {new Date().getFullYear()} CampusBridge.
                        All rights reserved.
                    </p>

                    <p>
                        Built for students and their future.
                    </p>
                </div>
            </div>
        </footer>
    );
}