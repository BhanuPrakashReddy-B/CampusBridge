import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    motion as Motion,
    AnimatePresence
} from "framer-motion";

import {
    ChevronDown,
    UserRound,
    Settings,
    LogOut,
    ShieldCheck
} from "lucide-react";

import toast from "react-hot-toast";

import { useAuth } from "../../hooks/useAuth";
import { ROUTES } from "../../constants/route.constants";

export default function ProfileMenu() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const [open, setOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    const menuRef = useRef(null);
    const triggerRef = useRef(null);

    const initials = user?.name
        ?.trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((name) => name[0].toUpperCase())
        .join("") || "U";

    // ---------------- CLOSE DROPDOWN ----------------

    useEffect(() => {
        if (!open) return;

        const handleOutsideClick = (event) => {
            if (!menuRef.current?.contains(event.target)) {
                setOpen(false);
            }
        };

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                setOpen(false);
                triggerRef.current?.focus();
            }
        };

        document.addEventListener("pointerdown", handleOutsideClick);
        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener(
                "pointerdown",
                handleOutsideClick
            );

            document.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };
    }, [open]);

    // ---------------- LOGOUT ----------------

    const handleLogout = async () => {
        setLoggingOut(true);

        try {
            await logout();

            setOpen(false);
            toast.success("Logged out successfully");

            navigate(ROUTES.LOGIN, { replace: true });

        } catch {
            toast.error("Unable to complete logout. Please try again.");

        } finally {
            setLoggingOut(false);
        }
    };

    const links = [
        {
            label: "My Profile",
            path: ROUTES.PROFILE,
            icon: UserRound
        },
        {
            label: "Settings",
            path: ROUTES.SETTINGS,
            icon: Settings
        },
        ...(user?.role === "admin"
            ? [{
                label: "Admin Dashboard",
                path: ROUTES.ADMIN,
                icon: ShieldCheck
            }]
            : [])
    ];

    return (
        <div ref={menuRef} className="relative">
            <button
                ref={triggerRef}
                type="button"
                onClick={() => setOpen((previous) => !previous)}
                aria-label="Account options"
                aria-expanded={open}
                aria-controls="profile-dropdown"
                className="flex items-center gap-2 rounded-xl p-1.5 transition-colors hover:bg-surface-hover"
            >
                {user?.avatar ? (
                    <img
                        src={user.avatar}
                        alt=""
                        className="size-9 rounded-full object-cover"
                    />
                ) : (
                    <div className="gradient-brand flex size-9 items-center justify-center rounded-full text-xs font-bold text-white">
                        {initials}
                    </div>
                )}

                <div className="hidden max-w-32 text-left xl:block">
                    <p className="truncate text-sm font-semibold">
                        {user?.name || "Student"}
                    </p>

                    <p className="truncate text-xs text-muted">
                        @{user?.username || "student"}
                    </p>
                </div>

                <ChevronDown
                    size={16}
                    className="hidden text-muted sm:block"
                />
            </button>

            <AnimatePresence>
                {open && (
                    <Motion.div
                        id="profile-dropdown"
                        initial={{ opacity: 0, y: -5, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -5, scale: 0.98 }}
                        transition={{ duration: 0.15 }}
                        className="fixed right-2 top-navbar z-50 mt-2 w-64 max-w-[calc(100vw-16px)] sm:absolute sm:right-0 sm:top-full sm:mt-3 overflow-hidden rounded-2xl border border-border bg-surface shadow-xl"
                    >
                        <div className="border-b border-border bg-linear-to-br from-indigo-500/10 to-fuchsia-500/10 p-4">
                            <p className="truncate font-semibold">
                                {user?.name}
                            </p>

                            <p className="mt-1 truncate text-xs text-muted">
                                {user?.email}
                            </p>

                            <span className="mt-2 inline-block rounded-full bg-primary-soft px-2.5 py-1 text-xs font-medium capitalize text-primary-text">
                                {user?.role || "student"}
                            </span>
                        </div>

                        <div className="space-y-1 p-2">
                            {links.map((item) => {
                                const Icon = item.icon;

                                return (
                                    <Link
                                        key={item.path}
                                        to={item.path}
                                        onClick={() => setOpen(false)}
                                        className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium hover:bg-primary-soft"
                                    >
                                        <Icon
                                            size={18}
                                            className="text-primary-text"
                                        />

                                        {item.label}
                                    </Link>
                                );
                            })}
                        </div>

                        <div className="border-t border-border p-2">
                            <button
                                type="button"
                                onClick={handleLogout}
                                disabled={loggingOut}
                                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-danger hover:bg-danger-soft disabled:opacity-50"
                            >
                                <LogOut size={18} />

                                {loggingOut
                                    ? "Logging out..."
                                    : "Logout"
                                }
                            </button>
                        </div>
                    </Motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}