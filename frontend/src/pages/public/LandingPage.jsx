import { Navigate } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth";
import { ROUTES } from "../../constants/route.constants";

import PageLoader from "../../components/common/PageLoader";
import HeroSection from "../../components/landing/HeroSection";
import FeaturesSection from "../../components/landing/FeaturesSection";
import HowItWorksSection from "../../components/landing/HowItWorksSection";
import AIShowcaseSection from "../../components/landing/AIShowcaseSection";
import CommunitySection from "../../components/landing/CommunitySection";
import CTASection from "../../components/landing/CTASection";

export default function LandingPage() {
    const { isAuthenticated, isLoading } = useAuth();

    if (isLoading) {
        return <PageLoader />;
    }

    if (isAuthenticated) {
        return <Navigate to={ROUTES.HOME} replace />;
    }

    return (
        <main>
            <HeroSection />
            <FeaturesSection />
            <HowItWorksSection />
            <AIShowcaseSection />
            <CommunitySection />
            <CTASection />
        </main>
    );
}