import { Link } from "react-router-dom";

import {
    BriefcaseBusiness,
    MessagesSquare,
    ChevronRight,
    X
} from "lucide-react";

import { ROUTES } from "../../constants/route.constants";

const createOptions = [
    {
        title: "Share Experience",
        description: "Share your placement or internship journey.",
        path: ROUTES.CREATE_EXPERIENCE,
        icon: BriefcaseBusiness,
        color: "bg-emerald-700"
    },
    {
        title: "Ask a Question",
        description: "Get guidance from the student community.",
        path: ROUTES.CREATE_QUESTION,
        icon: MessagesSquare,
        color: "bg-blue-700"
    }
];

export default function CreateMenu({ onClose }) {
    return (
        <section
            aria-label="Create content"
            className="rounded-t-3xl border border-border bg-surface p-5 shadow-2xl shadow-2xl"
        >
            <div className="mb-5 flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-extrabold">
                        Create
                    </h2>

                    <p className="mt-1 text-xs text-muted">
                        Contribute to your community.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close create menu"
                    className="rounded-xl p-2 text-muted hover:bg-surface-hover"
                >
                    <X size={22} />
                </button>
            </div>

            <div className="space-y-3">
                {createOptions.map((item) => {
                    const Icon = item.icon;

                    return (
                        <Link
                            key={item.path}
                            to={item.path}
                            onClick={onClose}
                            className="flex items-center gap-4 rounded-2xl border border-border p-4 transition-colors hover:bg-surface-hover"
                        >
                            <div className={`shrink-0 rounded-xl p-3 text-white ${item.color}`}>
                                <Icon size={23} />
                            </div>

                            <div className="min-w-0 flex-1">
                                <h3 className="text-sm font-semibold">
                                    {item.title}
                                </h3>

                                <p className="mt-1 text-xs leading-relaxed text-muted">
                                    {item.description}
                                </p>
                            </div>

                            <ChevronRight
                                size={18}
                                className="shrink-0 text-muted"
                            />
                        </Link>
                    );
                })}
            </div>
        </section>
    );
}