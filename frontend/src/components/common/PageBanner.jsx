import { cn } from "../../utils/cn";

const themes = {
    home: "from-slate-950 via-slate-900 to-violet-900",
    career: "from-sky-950 to-teal-900",
    community: "from-orange-950 to-amber-900",
    network: "from-emerald-950 to-emerald-800",
    messages: "from-slate-950 to-blue-900",
    requests: "from-green-950 to-teal-800",
    "profile-edit": "from-blue-950 to-blue-800",
    resume: "from-rose-800 to-orange-700",
    ai: "from-violet-800 to-fuchsia-700",
    bookmark: "from-amber-900 to-amber-700",
    notifications: "from-pink-950 to-rose-800",
    profile: "from-teal-950 to-cyan-800",
    settings: "from-zinc-900 to-slate-700",
    admin: "from-indigo-950 to-violet-800"
};

export default function PageBanner({ title, description, eyebrow, icon: Icon, theme = "home", children, className }) {
    return (
        <header className={cn("relative isolate overflow-hidden rounded-3xl bg-linear-to-br p-5 text-white shadow-lg sm:p-8", themes[theme] || themes.home, className)}>
            <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 size-64 rounded-full border-[32px] border-white/10" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-24 size-48 rounded-full bg-white/10" />
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    {Icon && <div className="mb-4 inline-flex rounded-2xl border border-white/25 bg-white/15 p-3"><Icon size={26} aria-hidden="true" /></div>}
                    {eyebrow && <p className="mb-2 text-xs font-bold uppercase tracking-widest text-white/90">{eyebrow}</p>}
                    <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
                    {description && <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/90">{description}</p>}
                </div>
                {children && <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>}
            </div>
        </header>
    );
}
