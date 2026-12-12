import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";

import LandingNavbar from "../landing/LandingNavbar";
import LandingFooter from "../landing/LandingFooter";

export default function PublicLayout() {
    const { pathname, hash } = useLocation();

    useEffect(() => {
        if (hash) {
            const element = document.getElementById(hash.slice(1));

            if (element) {
                element.scrollIntoView();
            }
        } else {
            window.scrollTo({
                top: 0,
                behavior: "instant"
            });
        }
    }, [pathname, hash]);

    return (
        <div className="flex min-h-screen flex-col bg-background text-foreground">
            <LandingNavbar />

            <div className="flex-1">
                <Outlet />
            </div>

            <LandingFooter />
        </div>
    );
}