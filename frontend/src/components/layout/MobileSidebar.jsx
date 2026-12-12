import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { GraduationCap, X } from "lucide-react";

import { useAuth } from "../../hooks/useAuth";
import { ROUTES } from "../../constants/route.constants";

import {
    NAVIGATION_GROUPS,
    ACCOUNT_NAVIGATION,
    ADMIN_NAVIGATION,
    ABOUT_NAVIGATION
} from "../../constants/navigation.constants";

import SidebarItem from "./SidebarItem";

export default function MobileSidebar({
    open,
    onClose
}) {
    const { user } = useAuth();
    const dialogRef = useRef(null);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (open && !dialog.open) {
            dialog.showModal();
        }

        if (!open && dialog.open) {
            dialog.close();
        }
    }, [open]);

    useEffect(() => {
        if (!open) return;

        const previousOverflow = document.body.style.overflow;

        document.body.style.overflow = "hidden";

        const media = window.matchMedia("(min-width: 768px)");

        const handleResize = (event) => {
            if (event.matches) onClose();
        };

        media.addEventListener("change", handleResize);

        return () => {
            document.body.style.overflow = previousOverflow;
            media.removeEventListener("change", handleResize);
        };
    }, [open, onClose]);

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
        <dialog
            ref={dialogRef}
            aria-label="Mobile navigation"
            onCancel={onClose}
            onClose={onClose}
            onClick={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
            className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-black/60"
        >
            <aside className="flex h-full w-[min(85vw,320px)] flex-col bg-linear-to-br from-[#10102b] via-[#21184b] to-[#312e81] text-white shadow-2xl animate-slide-up">
                <div className="flex shrink-0 items-center justify-between border-b border-white/10 p-4">
                    <Link
                        to={ROUTES.HOME}
                        onClick={onClose}
                        className="flex items-center gap-3"
                    >
                        <GraduationCap
                            size={29}
                            className="text-indigo-200"
                        />

                        <span className="text-lg font-bold">
                            CampusBridge
                        </span>
                    </Link>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close navigation"
                        className="rounded-xl p-2 hover:bg-white/10"
                    >
                        <X size={23} />
                    </button>
                </div>

                <nav className="flex-1 space-y-4 overflow-y-auto p-4">
                    {groups.map((group) => (
                        <div key={group.title}>
                            <h2 className="mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-indigo-200">
                                {group.title}
                            </h2>

                            <div className="space-y-1">
                                {group.items.map((item) => (
                                    <SidebarItem
                                        key={item.path}
                                        item={item}
                                        onClick={onClose}
                                    />
                                ))}
                            </div>
                        </div>
                    ))}
                </nav>

                <div className="shrink-0 border-t border-white/10 p-3">
                    {ACCOUNT_NAVIGATION.map((item) => (
                        <SidebarItem
                            key={item.path}
                            item={item}
                            onClick={onClose}
                        />
                    ))}
                    <SidebarItem item={ABOUT_NAVIGATION} onClick={onClose} />
                </div>
            </aside>
        </dialog>
    );
}