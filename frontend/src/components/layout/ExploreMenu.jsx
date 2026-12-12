import { Link } from "react-router-dom";

import {
    BriefcaseBusiness,
    MessagesSquare,
    Users,
    Bookmark,
    ChevronRight,
    X
} from "lucide-react";

import { ROUTES } from "../../constants/route.constants";

const exploreOptions = [
    {
        label: "Interview Experiences",
        path: ROUTES.EXPERIENCES,
        icon: BriefcaseBusiness,
        color: "bg-sky-700"
    },
    {
        label: "Community Q&A",
        path: ROUTES.QUESTIONS,
        icon: MessagesSquare,
        color: "bg-orange-700"
    },
    {
        label: "Discover Students",
        path: ROUTES.STUDENTS,
        icon: Users,
        color: "bg-teal-700"
    },
    {
        label: "Bookmarks",
        path: ROUTES.BOOKMARKS,
        icon: Bookmark,
        color: "bg-amber-700"
    }
];

export default function ExploreMenu({ onClose }) {
    return (
        <section
            aria-label="Explore CampusBridge"
            className="rounded-t-3xl border border-border bg-surface p-5 shadow-2xl shadow-2xl"
        >
            <div className="mb-5 flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-extrabold">
                        Explore
                    </h2>

                    <p className="mt-1 text-xs text-muted">
                        Discover your student community.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close explore menu"
                    className="rounded-xl p-2 text-muted hover:bg-surface-hover"
                >
                    <X size={22} />
                </button>
            </div>

            <div className="space-y-2">
                {exploreOptions.map((item) => {
                    const Icon = item.icon;

                    return (
                        <Link
                            key={item.path}
                            to={item.path}
                            onClick={onClose}
                            className="flex items-center gap-3 rounded-2xl border border-border bg-surface-secondary p-3 transition-colors hover:bg-primary-soft"
                        >
                            <div className={`rounded-xl p-3 text-white ${item.color}`}>
                                <Icon size={21} />
                            </div>

                            <span className="flex-1 text-sm font-medium">
                                {item.label}
                            </span>

                            <ChevronRight
                                size={18}
                                className="text-muted"
                            />
                        </Link>
                    );
                })}
            </div>
        </section>
    );
}