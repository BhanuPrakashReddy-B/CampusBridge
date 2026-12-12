import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    Search,
    Bell,
    Menu,
    GraduationCap,
    PanelLeft,
    Plus,
    Sparkles
} from "lucide-react";

import { ROUTES } from "../../constants/route.constants";

import { useUnreadNotifications } from "../../hooks/useNotifications";
import ThemeToggle from "../ui/ThemeToggle";
import ProfileMenu from "./ProfileMenu";

export default function Navbar({
    onToggleSidebar,
    onOpenMobileMenu
}) {
    const [search, setSearch] = useState("");
    const navigate = useNavigate();
    const { data: unread = 0 } = useUnreadNotifications();

    // ---------------- SEARCH ----------------

    const handleSearch = (event) => {
        event.preventDefault();

        const query = search.trim();

        if (!query) return;

        const params = new URLSearchParams({
            search: query
        });

        navigate(`${ROUTES.EXPERIENCES}?${params.toString()}`);

        setSearch("");
    };

    return (
        <header className="sticky top-0 z-30 border-b border-border bg-surface/95 shadow-sm backdrop-blur-xl">
            <div className="flex h-navbar items-center justify-between gap-1 px-2 sm:gap-3 sm:px-6">

                {/* MOBILE BRAND */}

                <Link
                    to={ROUTES.HOME}
                    className="flex min-w-0 flex-1 items-center gap-1.5 md:hidden"
                >
                    <div className="gradient-brand shrink-0 rounded-xl p-1.5 text-white sm:p-2">
                        <GraduationCap size={22} />
                    </div>

                    <span className="truncate text-sm font-bold sm:text-lg">
                        CampusBridge
                    </span>
                </Link>

                {/* DESKTOP SEARCH */}

                <div className="hidden min-w-0 flex-1 items-center gap-4 md:flex">
                    <button
                        type="button"
                        onClick={onToggleSidebar}
                        aria-label="Toggle sidebar"
                        className="shrink-0 rounded-xl p-2.5 text-secondary transition-colors hover:bg-surface-hover"
                    >
                        <PanelLeft size={22} />
                    </button>

                    <form
                        onSubmit={handleSearch}
                        role="search"
                        className="relative w-full max-w-md"
                    >
                        <Search
                            size={19}
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                        />

                        <input
                            type="search"
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                            aria-label="Search interview experiences"
                            placeholder="Search interview experiences..."
                            maxLength={100}
                            className="w-full rounded-xl border border-border bg-surface-secondary py-2.5 pl-11 pr-4 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15"
                        />
                    </form>
                </div>

                <Link to={ROUTES.CREATE_EXPERIENCE} className="hidden items-center gap-2 rounded-xl bg-linear-to-r from-indigo-600 to-violet-600 px-3 py-2.5 text-sm font-semibold text-white shadow-md xl:flex">
                    <Plus size={18} /> Share experience
                </Link>
                <Link to={ROUTES.AI_ASSISTANT} title="AI Assistant" aria-label="AI Assistant" className="hidden rounded-xl bg-violet-500/10 p-2.5 text-violet-600 hover:bg-violet-500/20 dark:text-violet-300 lg:block">
                    <Sparkles size={21} />
                </Link>
                {/* RIGHT NAVIGATION */}

                <div className="flex shrink-0 items-center gap-0 sm:gap-3">
                    <Link
                        to={ROUTES.EXPERIENCES}
                        aria-label="Search experiences"
                        className="hidden rounded-xl p-2.5 text-secondary hover:bg-surface-hover sm:block md:hidden"
                    >
                        <Search size={21} />
                    </Link>

                    <ThemeToggle compact className="hidden min-[360px]:inline-flex" />

                    <Link
                        to={ROUTES.NOTIFICATIONS}
                        aria-label={`Notifications, ${unread} unread`}
                        className="relative rounded-xl p-2 text-secondary transition-colors hover:bg-surface-hover hover:text-primary-text sm:p-2.5"
                    >
                        <Bell size={22} className="text-pink-600 dark:text-pink-300" />
                        {unread > 0 && <span className="absolute right-0 top-0 rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">{unread > 99 ? "99+" : unread}</span>}
                    </Link>

                    <div className="hidden h-8 w-px bg-border sm:block" />

                    <ProfileMenu />

                    <button
                        type="button"
                        onClick={onOpenMobileMenu}
                        aria-label="Open navigation menu"
                        className="rounded-xl p-2 text-secondary hover:bg-surface-hover md:hidden"
                    >
                        <Menu size={23} />
                    </button>
                </div>
            </div>
        </header>
    );
}