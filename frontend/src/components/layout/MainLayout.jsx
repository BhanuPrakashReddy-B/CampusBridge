import {
    useCallback,
    useEffect,
    useState
} from "react";

import { Outlet, useLocation } from "react-router-dom";

import ChatProvider from "../../context/ChatProvider";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import MobileSidebar from "./MobileSidebar";
import MobileNavigation from "./MobileNavigation";

import {
    SIDEBAR_STORAGE_KEY
} from "../../constants/navigation.constants";

import { cn } from "../../utils/cn";

// ---------------- INITIAL SIDEBAR STATE ----------------

function getInitialSidebarState() {
    try {
        const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);

        if (saved !== null) {
            return saved === "true";
        }
    } catch {
        // Continue when local storage is unavailable.
    }

    return window.innerWidth < 1280;
}

export default function MainLayout() {
    const [collapsed, setCollapsed] = useState(
        getInitialSidebarState
    );

    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const { pathname } = useLocation();

    // ---------------- SIDEBAR CONTROLS ----------------

    const toggleSidebar = useCallback(() => {
        setCollapsed((previous) => !previous);
    }, []);

    const openMobileMenu = useCallback(() => {
        setMobileMenuOpen(true);
    }, []);

    const closeMobileMenu = useCallback(() => {
        setMobileMenuOpen(false);
    }, []);

    // ---------------- SAVE SIDEBAR PREFERENCE ----------------

    useEffect(() => {
        try {
            localStorage.setItem(
                SIDEBAR_STORAGE_KEY,
                String(collapsed)
            );
        } catch {
            // Navigation remains functional without storage.
        }
    }, [collapsed]);

    // ---------------- SCROLL ON NAVIGATION ----------------

    useEffect(() => {
        window.scrollTo({
            top: 0,
            behavior: "instant"
        });
    }, [pathname]);

    return (
        <ChatProvider>
        <div className="min-h-screen min-w-0 w-full bg-background text-foreground">

            {/* DESKTOP SIDEBAR */}

            <Sidebar
                collapsed={collapsed}
                onToggle={toggleSidebar}
            />

            {/* MOBILE SIDEBAR */}

            <MobileSidebar
                open={mobileMenuOpen}
                onClose={closeMobileMenu}
            />

            {/* MAIN CONTENT */}

            <div
                className={cn(
                    "flex min-h-screen min-w-0 flex-col transition-[margin] duration-[250ms] ease-in-out",
                    collapsed
                        ? "md:ml-sidebar-collapsed"
                        : "md:ml-sidebar"
                )}
            >
                <Navbar
                    onToggleSidebar={toggleSidebar}
                    onOpenMobileMenu={openMobileMenu}
                />

                <main
                    id="main-content"
                    className="min-w-0 w-full flex-1 pb-[calc(68px+env(safe-area-inset-bottom))] md:pb-0"
                >
                    <div className="page-container py-5 sm:py-7">
                        <Outlet />
                    </div>
                </main>
            </div>

            {/* MOBILE BOTTOM NAVIGATION */}

            <MobileNavigation />
        </div>
        </ChatProvider>
    );
}