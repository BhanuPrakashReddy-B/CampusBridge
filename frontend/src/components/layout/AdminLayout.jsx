import { Link, NavLink, Outlet } from "react-router-dom";
import {
    ShieldCheck,
    LayoutDashboard,
    Users,
    Flag,
    Database,
    ArrowLeft
} from "lucide-react";

import { ROUTES } from "../../constants/route.constants";
import { cn } from "../../utils/cn";
import ThemeToggle from "../ui/ThemeToggle";

const navigation = [
    {
        label: "Dashboard",
        path: ROUTES.ADMIN,
        icon: LayoutDashboard
    },
    {
        label: "Manage Users",
        path: ROUTES.ADMIN_USERS,
        icon: Users
    },
    {
        label: "Reports & Moderation",
        path: ROUTES.ADMIN_REPORTS,
        icon: Flag
    },
    {
        label: "Knowledge Base",
        path: ROUTES.ADMIN_KNOWLEDGE,
        icon: Database
    }
];

export default function AdminLayout() {
    return (
        <div className="min-h-screen bg-background text-foreground">

            <header className="admin-header px-4 py-5 text-white sm:px-8">

                <div className="flex flex-wrap items-center justify-between gap-4">

                    <div className="flex items-center gap-3">
                        <ShieldCheck size={30} className="text-cyan-200" />

                        <div>
                            <h1 className="text-xl font-bold">
                                CampusBridge Admin
                            </h1>

                            <p className="text-xs text-cyan-200">
                                Administration Portal
                            </p>
                        </div>
                    </div>

                    <Link
                        to={ROUTES.HOME}
                        className="flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-sm hover:bg-white/20"
                    >
                        <ArrowLeft size={16} />
                        Back to CampusBridge
                    </Link>
                </div>
            </header>

            <div className="flex flex-wrap items-center justify-between gap-3 admin-nav border-b px-4 py-3 sm:px-8">

                <nav className="flex flex-wrap gap-2">

                    {navigation.map((item) => {
                        const Icon = item.icon;

                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                end={item.path === ROUTES.ADMIN}
                                className={({ isActive }) => cn(
                                    "flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium",
                                    isActive
                                        ? "admin-nav-active text-white"
                                        : "text-slate-200 hover:bg-white/10"
                                )}
                            >
                                <Icon size={18} className="admin-nav-icon" aria-hidden="true" />
                                {item.label}
                            </NavLink>
                        );
                    })}
                </nav>

                <ThemeToggle compact />
            </div>

            <main className="mx-auto max-w-[1600px] px-3 py-5 sm:px-8">
                <Outlet />
            </main>
        </div>
    );
}