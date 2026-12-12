import {
    House,
    BriefcaseBusiness,
    MessagesSquare,
    Users,
    Bookmark,
    MessageCircle,
    UserPlus,
    Bell,
    FileText,
    Sparkles,
    Settings,
    UserRound,
    LayoutDashboard,
    ShieldCheck,
    Database,
    Flag,
    Info
} from "lucide-react";

import { ROUTES } from "./route.constants";

export const NAVIGATION_GROUPS = [
    {
        title: "Workspace",
        items: [
            {
                label: "Home",
                path: ROUTES.HOME,
                icon: House,
                iconColor: "text-indigo-300",
                end: true
            },
            {
                label: "Interview Experiences",
                path: ROUTES.EXPERIENCES,
                icon: BriefcaseBusiness,
                iconColor: "text-sky-300"
            },
            {
                label: "Community Q&A",
                path: ROUTES.QUESTIONS,
                icon: MessagesSquare,
                iconColor: "text-orange-300"
            },
            {
                label: "Discover Students",
                path: ROUTES.STUDENTS,
                icon: Users,
                iconColor: "text-emerald-300"
            },
            {
                label: "Bookmarks",
                path: ROUTES.BOOKMARKS,
                icon: Bookmark,
                iconColor: "text-amber-300"
            }
        ]
    },
    {
        title: "Network",
        items: [
            {
                label: "Messages",
                path: ROUTES.MESSAGES,
                icon: MessageCircle,
                iconColor: "text-blue-300"
            },
            {
                label: "Message Requests",
                path: ROUTES.MESSAGE_REQUESTS,
                icon: UserPlus,
                iconColor: "text-teal-300"
            },
            {
                label: "Notifications",
                path: ROUTES.NOTIFICATIONS,
                icon: Bell,
                iconColor: "text-pink-300"
            }
        ]
    },
    {
        title: "AI Tools",
        items: [
            {
                label: "Resume Analyzer",
                path: ROUTES.RESUME_ANALYZER,
                icon: FileText,
                iconColor: "text-rose-300"
            },
            {
                label: "AI Assistant",
                path: ROUTES.AI_ASSISTANT,
                icon: Sparkles,
                iconColor: "text-violet-300"
            }
        ]
    }
];

export const ACCOUNT_NAVIGATION = [
    {
        label: "My Profile",
        path: ROUTES.PROFILE,
        icon: UserRound,
                iconColor: "text-cyan-300"
    },
    {
        label: "Settings",
        path: ROUTES.SETTINGS,
        icon: Settings,
                iconColor: "text-slate-300"
    }
];

export const ABOUT_NAVIGATION = {
    label: "About CampusBridge",
    path: ROUTES.ABOUT,
    icon: Info,
    iconColor: "text-cyan-300",
    end: true
};

export const ADMIN_NAVIGATION = [
    {
        label: "Admin Dashboard",
        path: ROUTES.ADMIN,
        icon: LayoutDashboard,
        iconColor: "text-violet-300",
        end: true
    },
    {
        label: "Manage Users",
        path: ROUTES.ADMIN_USERS,
        icon: ShieldCheck,
                iconColor: "text-emerald-300"
    },
    {
        label: "Reports",
        path: ROUTES.ADMIN_REPORTS,
        icon: Flag,
                iconColor: "text-rose-300"
    },
    {
        label: "Knowledge Base",
        path: ROUTES.ADMIN_KNOWLEDGE,
        icon: Database,
                iconColor: "text-sky-300"
    }
];

export const SIDEBAR_STORAGE_KEY =
    "campusbridge-sidebar-collapsed";