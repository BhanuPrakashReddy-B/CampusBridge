import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";

import {
    Plus,
    BriefcaseBusiness,
    Clock3,
    RefreshCw
} from "lucide-react";

import { ROUTES } from "../../constants/route.constants";

import {
    EXPERIENCE_QUERY_KEYS
} from "../../constants/experience.constants";

import Button from "../../components/ui/Button";
import PageBanner from "../../components/common/PageBanner";
import ExperienceFeed from "../../components/experiences/ExperienceFeed";

export default function HomePage() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    // ---------------- REFRESH FEED ----------------

    const handleRefresh = () => {
        queryClient.resetQueries({
            queryKey: EXPERIENCE_QUERY_KEYS.feed
        });
    };

    return (
        <section className="feature-page feature-home mx-auto w-full max-w-4xl animate-fade-in">

            {/* PAGE HEADER */}

            <PageBanner
                theme="home"
                icon={BriefcaseBusiness}
                eyebrow="CampusBridge • Career community"
                title="Interview Experiences"
                description="Learn from real interview journeys and prepare for your next opportunity."
                className="mb-6 sm:mb-8"
            >
                <Button
                    variant="outline"
                    leftIcon={Plus}
                    onClick={() => navigate(ROUTES.CREATE_EXPERIENCE)}
                    className="border-white/40 bg-white text-indigo-800 hover:bg-indigo-50"
                >
                    Share Experience
                </Button>
            </PageBanner>

            {/* FEED HEADER */}

            <div className="feature-toolbar mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                <div className="flex items-center gap-2">
                    <span className="size-2 rounded-full bg-emerald-500" />

                    <h2 className="text-base font-bold">
                        Latest Experiences
                    </h2>
                </div>

                <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1.5 text-xs text-muted">
                        <Clock3 size={15} />
                        Newest first
                    </span>

                    <button
                        type="button"
                        onClick={handleRefresh}
                        aria-label="Refresh experience feed"
                        title="Refresh feed"
                        className="rounded-lg p-2 text-muted transition-colors hover:bg-surface-hover hover:text-primary-text"
                    >
                        <RefreshCw size={18} />
                    </button>
                </div>
            </div>

            {/* INTERVIEW EXPERIENCE FEED */}

            <ExperienceFeed />
        </section>
    );
}