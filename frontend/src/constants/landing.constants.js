import {
    BriefcaseBusiness,
    MessagesSquare,
    Users,
    MessageCircle,
    FileText,
    Sparkles,
    Bookmark,
    UserPlus,
    BookOpen,
    TrendingUp
} from "lucide-react";

export const LANDING_FEATURES = [
    {
        title: "Interview Experiences",
        description: "Learn from real placement and internship journeys, interview rounds and preparation strategies shared by students.",
        icon: BriefcaseBusiness,
        gradient: "from-emerald-950 to-emerald-700",
        accent: "text-emerald-200",
        featured: true
    },
    {
        title: "Community Q&A",
        description: "Ask questions, exchange knowledge and get guidance from seniors and fellow students.",
        icon: MessagesSquare,
        gradient: "from-blue-950 to-blue-700",
        accent: "text-blue-200"
    },
    {
        title: "Discover Students",
        description: "Find students based on their skills, interests, department and career journey.",
        icon: Users,
        gradient: "from-teal-950 to-teal-700",
        accent: "text-teal-200"
    },
    {
        title: "Private Messaging",
        description: "Send connection requests and start meaningful conversations when they are accepted.",
        icon: MessageCircle,
        gradient: "from-indigo-950 to-indigo-700",
        accent: "text-indigo-200"
    },
    {
        title: "AI Resume Analyzer",
        description: "Evaluate resume relevance, identify missing skills and receive actionable AI recommendations.",
        icon: FileText,
        gradient: "from-rose-950 to-rose-700",
        accent: "text-rose-200"
    },
    {
        title: "AI Assistant",
        description: "Get campus information, placement guidance and answers powered by intelligent retrieval.",
        icon: Sparkles,
        gradient: "from-violet-950 to-violet-700",
        accent: "text-violet-200",
        featured: true
    },
    {
        title: "Bookmarks",
        description: "Save valuable interview experiences and revisit them whenever you need.",
        icon: Bookmark,
        gradient: "from-amber-950 to-amber-700",
        accent: "text-amber-200"
    }
];

export const HOW_IT_WORKS = [
    {
        number: "01",
        title: "Join",
        description: "Create your student profile and become part of the campus community.",
        icon: UserPlus,
        color: "bg-indigo-700"
    },
    {
        number: "02",
        title: "Connect",
        description: "Discover seniors, peers and students with similar career interests.",
        icon: Users,
        color: "bg-teal-700"
    },
    {
        number: "03",
        title: "Learn",
        description: "Explore interview experiences, ask questions and exchange knowledge.",
        icon: BookOpen,
        color: "bg-blue-700"
    },
    {
        number: "04",
        title: "Grow",
        description: "Improve your resume and prepare for opportunities using AI-powered tools.",
        icon: TrendingUp,
        color: "bg-violet-700"
    }
];