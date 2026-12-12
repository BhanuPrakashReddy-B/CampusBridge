import { useEffect, useRef, useState } from "react";
import {
    Link,
    NavLink,
    useLocation,
    matchPath
} from "react-router-dom";

import {
    House,
    Compass,
    Plus,
    MessageCircle,
    Sparkles,
    FileText,
    ChevronRight,
    X
} from "lucide-react";

import { ROUTES } from "../../constants/route.constants";
import { cn } from "../../utils/cn";

import CreateMenu from "./CreateMenu";
import ExploreMenu from "./ExploreMenu";

const navClassName =
    "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl py-2 text-[10px] font-medium transition-colors";

export default function MobileNavigation() {
    const [activeMenu, setActiveMenu] = useState(null);

    const dialogRef = useRef(null);
    const location = useLocation();

    const closeMenu = () => setActiveMenu(null);

    const matchesRoute = (path) =>
        Boolean(matchPath(
            { path, end: false },
            location.pathname
        ));

    const exploreActive = [
        ROUTES.EXPERIENCES,
        ROUTES.QUESTIONS,
        ROUTES.STUDENTS,
        ROUTES.BOOKMARKS
    ].some(matchesRoute);

    const aiActive = [
        ROUTES.AI_ASSISTANT,
        ROUTES.RESUME_ANALYZER
    ].some(matchesRoute);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (activeMenu && !dialog.open) {
            dialog.showModal();
        }

        if (!activeMenu && dialog.open) {
            dialog.close();
        }
    }, [activeMenu]);

    useEffect(() => {
        if (!activeMenu) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const media = window.matchMedia("(min-width: 768px)");

        const handleResize = (event) => {
            if (event.matches) setActiveMenu(null);
        };

        media.addEventListener("change", handleResize);

        return () => {
            document.body.style.overflow = previousOverflow;
            media.removeEventListener("change", handleResize);
        };
    }, [activeMenu]);

    const aiOptions = [
        {
            title: "Resume Analyzer",
            path: ROUTES.RESUME_ANALYZER,
            icon: FileText,
            color: "bg-rose-700"
        },
        {
            title: "AI Assistant",
            path: ROUTES.AI_ASSISTANT,
            icon: Sparkles,
            color: "bg-violet-700"
        }
    ];

    return (
        <>
            <nav
                aria-label="Mobile bottom navigation"
                className="fixed inset-x-0 bottom-0 z-40 min-w-0 max-w-full border-t border-white/10 bg-linear-to-br from-[#10102b] via-[#21184b] to-[#312e81] px-1 sm:px-2 pb-[env(safe-area-inset-bottom)] text-indigo-200 shadow-xl md:hidden"
            >
                <div className="flex h-mobile-nav items-center justify-between gap-0 sm:gap-1">
                    <NavLink
                        to={ROUTES.HOME}
                        end
                        className={({ isActive }) =>
                            cn(
                                navClassName,
                                isActive
                                    ? "bg-indigo-500/20 text-white"
                                    : "hover:bg-white/10"
                            )
                        }
                    >
                        <House size={22} className="text-indigo-300" />
                        Home
                    </NavLink>

                    <button
                        type="button"
                        onClick={() => setActiveMenu("explore")}
                        aria-expanded={activeMenu === "explore"}
                        className={cn(
                            navClassName,
                            exploreActive && "bg-indigo-500/20 text-white"
                        )}
                    >
                        <Compass size={22} className="text-emerald-300" />
                        Explore
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveMenu("create")}
                        aria-expanded={activeMenu === "create"}
                        className={navClassName}
                    >
                        <span className="flex size-9 items-center justify-center rounded-xl bg-linear-to-br from-indigo-500 to-fuchsia-600 text-white shadow-lg">
                            <Plus size={24} />
                        </span>

                        Create
                    </button>

                    <NavLink
                        to={ROUTES.MESSAGES}
                        className={({ isActive }) =>
                            cn(
                                navClassName,
                                isActive
                                    ? "bg-indigo-500/20 text-white"
                                    : "hover:bg-white/10"
                            )
                        }
                    >
                        <MessageCircle size={22} className="text-sky-300" />
                        Messages
                    </NavLink>

                    <button
                        type="button"
                        onClick={() => setActiveMenu("ai")}
                        aria-expanded={activeMenu === "ai"}
                        className={cn(
                            navClassName,
                            aiActive && "bg-indigo-500/20 text-white"
                        )}
                    >
                        <Sparkles size={22} className="text-fuchsia-300" />
                        AI
                    </button>
                </div>
            </nav>

            {/* MOBILE BOTTOM SHEETS */}

            <dialog
                ref={dialogRef}
                aria-label="Navigation options"
                onCancel={closeMenu}
                onClose={closeMenu}
                onClick={(event) => {
                    if (event.target === event.currentTarget) {
                        closeMenu();
                    }
                }}
                className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-black/50"
            >
                <div className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto pb-[env(safe-area-inset-bottom)] animate-slide-up">
                    {activeMenu === "create" && (
                        <CreateMenu onClose={closeMenu} />
                    )}

                    {activeMenu === "explore" && (
                        <ExploreMenu onClose={closeMenu} />
                    )}

                    {activeMenu === "ai" && (
                        <section className="rounded-t-3xl border border-border bg-surface p-5 shadow-2xl">
                            <div className="mb-5 flex items-center justify-between">
                                <div>
                                    <h2 className="text-xl font-extrabold">
                                        AI Tools
                                    </h2>

                                    <p className="mt-1 text-xs text-muted">
                                        Prepare smarter with AI.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={closeMenu}
                                    aria-label="Close AI menu"
                                    className="rounded-xl p-2 text-muted hover:bg-surface-hover"
                                >
                                    <X size={22} />
                                </button>
                            </div>

                            <div className="space-y-3">
                                {aiOptions.map((item) => {
                                    const Icon = item.icon;

                                    return (
                                        <Link
                                            key={item.path}
                                            to={item.path}
                                            onClick={closeMenu}
                                            className="flex items-center gap-3 rounded-xl border border-border p-4 hover:bg-surface-hover"
                                        >
                                            <div className={`rounded-xl p-3 text-white ${item.color}`}>
                                                <Icon size={23} />
                                            </div>

                                            <span className="flex-1 text-sm font-semibold">
                                                {item.title}
                                            </span>

                                            <ChevronRight
                                                size={18}
                                                className="text-muted"
                                            />
                                        </Link>
                                    );
                                })}
                            </div>
                        </section>
                    )}
                </div>
            </dialog>
        </>
    );
}