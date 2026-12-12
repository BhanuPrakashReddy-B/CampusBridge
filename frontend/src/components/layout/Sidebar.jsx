import { Link } from "react-router-dom";
import { motion as Motion } from "framer-motion";
import {
    GraduationCap,
    PanelLeftClose,
    PanelLeftOpen
} from "lucide-react";

import { useAuth } from "../../hooks/useAuth";
import { ROUTES } from "../../constants/route.constants";

import {
    NAVIGATION_GROUPS,
    ACCOUNT_NAVIGATION,
    ADMIN_NAVIGATION,
    ABOUT_NAVIGATION
} from "../../constants/navigation.constants";

import SidebarItem from "./SidebarItem";
import { cn } from "../../utils/cn";

export default function Sidebar({
    collapsed,
    onToggle
}) {
    const { user } = useAuth();

    const groups = [
        ...NAVIGATION_GROUPS,
        ...(user?.role === "admin"
            ? [{
                title: "Administration",
                items: ADMIN_NAVIGATION
            }]
            : [])
    ];

    return (
        <Motion.aside
            initial={false}
            animate={{ width: collapsed ? 76 : 260 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-y-0 left-0 z-40 hidden flex-col overflow-hidden border-r border-white/10 bg-linear-to-br from-[#10102b] via-[#21184b] to-[#312e81] text-white md:flex"
        >
            {/* BRAND */}

            <div className="flex h-navbar shrink-0 items-center border-b border-white/10 px-4">
                <Link
                    to={ROUTES.HOME}
                    aria-label="CampusBridge home"
                    className="flex min-w-0 items-center gap-3"
                >
                    <div className="shrink-0 rounded-xl bg-linear-to-br from-indigo-500 to-fuchsia-600 p-2.5 shadow-lg">
                        <GraduationCap
                            size={26}
                            className="text-indigo-200"
                        />
                    </div>

                    {!collapsed && (
                        <span className="truncate text-lg font-bold">
                            CampusBridge
                        </span>
                    )}
                </Link>
            </div>

            {/* NAVIGATION */}

            <nav
                aria-label="Sidebar navigation"
                className="flex-1 space-y-4 overflow-y-auto overflow-x-hidden px-3 py-5"
            >
                {groups.map((group) => (
                    <div key={group.title}>
                        {!collapsed ? (
                            <h2 className="mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-indigo-200">
                                {group.title}
                            </h2>
                        ) : (
                            <div className="mx-2 mb-3 border-t border-white/10" />
                        )}

                        <div className="space-y-1">
                            {group.items.map((item) => (
                                <SidebarItem
                                    key={item.path}
                                    item={item}
                                    collapsed={collapsed}
                                />
                            ))}
                        </div>
                    </div>
                ))}
            </nav>

            {/* ACCOUNT NAVIGATION */}

            <div className="shrink-0 space-y-1 border-t border-white/10 p-3">
                {ACCOUNT_NAVIGATION.map((item) => (
                    <SidebarItem
                        key={item.path}
                        item={item}
                        collapsed={collapsed}
                    />
                ))}

                <SidebarItem item={ABOUT_NAVIGATION} collapsed={collapsed} />

                <button
                    type="button"
                    onClick={onToggle}
                    aria-label={
                        collapsed
                            ? "Expand sidebar"
                            : "Collapse sidebar"
                    }
                    aria-expanded={!collapsed}
                    className={cn(
                        "flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-indigo-200 transition-colors hover:bg-white/10 hover:text-white",
                        collapsed && "justify-center px-2"
                    )}
                >
                    {collapsed
                        ? <PanelLeftOpen size={20} />
                        : <PanelLeftClose size={20} />
                    }

                    {!collapsed && <span>Collapse Sidebar</span>}
                </button>
            </div>
        </Motion.aside>
    );
}