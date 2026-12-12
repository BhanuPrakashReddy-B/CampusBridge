import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight, ArrowUp, CheckCircle, GraduationCap, House, BriefcaseBusiness, MessagesSquare, Users, UserPlus, MessageCircle, Bell, Bookmark, FileText, Sparkles, UserRound, Settings, LayoutDashboard, ShieldCheck, Flag, Database } from "lucide-react";
import { ROUTES } from "../../constants/route.constants";
import { useAuth } from "../../hooks/useAuth";

// ---------------- FEATURE GUIDE ----------------

const FEATURES = [
    { id: "home", title: "Home & career feed", icon: House, path: ROUTES.HOME, description: "Start with the latest interview experiences shared by the community.", points: ["Browse recent posts and open detailed interview journeys.", "Share your own experience to help other students."], action: "Open Home", background: "#1e3a8a", accent: "#93c5fd", adminOnly: false },
    { id: "experiences", title: "Interview Experiences", icon: BriefcaseBusiness, path: ROUTES.EXPERIENCES, description: "Learn how students prepared for internships and full-time interviews.", points: ["Search by company, role or tags; filter by opportunity, difficulty and result.", "Read interview rounds, questions, preparation tips and attachments.", "Like, comment, reply, bookmark or report content; create and manage your own posts."], action: "Explore Experiences", background: "#164e63", accent: "#67e8f9", adminOnly: false },
    { id: "questions", title: "Community Q&A", icon: MessagesSquare, path: ROUTES.QUESTIONS, description: "Ask questions and exchange practical knowledge with other students.", points: ["Browse categories, tags and solved or unanswered questions.", "Post answers, vote on helpful contributions and accept an answer to your own question.", "Edit your own contributions or report inappropriate content."], action: "Explore Q&A", background: "#78350f", accent: "#fcd34d", adminOnly: false },
    { id: "students", title: "Discover Students", icon: Users, path: ROUTES.STUDENTS, description: "Find seniors, juniors and peers with relevant interests and experience.", points: ["Search students and filter by department, graduation year, skills or placement status.", "Explore profiles, professional information and available social links.", "Send a message request when the student allows it."], action: "Discover Students", background: "#064e3b", accent: "#6ee7b7", adminOnly: false },
    { id: "requests", title: "Message Requests", icon: UserPlus, path: ROUTES.MESSAGE_REQUESTS, description: "Connect with other students through a consent-based request workflow.", points: ["Send a short introduction explaining why you want to connect.", "Review incoming and outgoing requests; accept, reject or cancel as appropriate.", "Start private conversations after a request is accepted."], action: "Open Requests", background: "#115e59", accent: "#99f6e4", adminOnly: false },
    { id: "messages", title: "Real-time Messaging", icon: MessageCircle, path: ROUTES.MESSAGES, description: "Continue conversations privately after connecting.", points: ["Exchange messages in real time using Socket.IO.", "See online presence, typing indicators and read receipts.", "Browse conversation history and delete your own messages."], action: "Open Messages", background: "#312e81", accent: "#c4b5fd", adminOnly: false },
    { id: "notifications", title: "Notifications", icon: Bell, path: ROUTES.NOTIFICATIONS, description: "Stay informed about relevant community and connection activity.", points: ["See updates for requests, comments, answers and other supported events.", "Open the related content directly from a notification.", "Mark notifications as read, filter them or clear read items."], action: "View Notifications", background: "#831843", accent: "#f9a8d4", adminOnly: false },
    { id: "bookmarks", title: "Bookmarks", icon: Bookmark, path: ROUTES.BOOKMARKS, description: "Keep useful interview experiences in your personal reading list.", points: ["Save experiences for later preparation.", "Return to saved posts from a single page.", "Remove bookmarks whenever you no longer need them."], action: "View Bookmarks", background: "#713f12", accent: "#fde68a", adminOnly: false },
    { id: "resume", title: "AI Resume Analyzer", icon: FileText, path: ROUTES.RESUME_ANALYZER, description: "Compare a PDF resume with a target job description.", points: ["Upload a resume and paste the job description.", "Review skill matching, semantic similarity and completeness scores, plus matched and missing skills.", "Optionally request AI suggestions. Scores are guidance, not official ATS results or hiring predictions."], action: "Analyze Resume", background: "#14532d", accent: "#86efac", adminOnly: false },
    { id: "assistant", title: "AI Assistant", icon: Sparkles, path: ROUTES.AI_ASSISTANT, description: "Ask career, university, programming and general questions in a conversational workspace.", points: ["Retrieve relevant community and indexed university information using RAG.", "Read source citations for grounded answers; verify important facts with official sources.", "Create, rename, search and delete conversations, ask follow-ups and copy responses."], action: "Open AI Assistant", background: "#164e63", accent: "#67e8f9", adminOnly: false },
    { id: "profile", title: "My Profile", icon: UserRound, path: ROUTES.PROFILE, description: "Build a student profile that helps others understand your background.", points: ["Manage your biography, avatar, department, graduation year and skills.", "Add placement information, company, role and professional links."], action: "View My Profile", background: "#155e75", accent: "#a5f3fc", adminOnly: false },
    { id: "settings", title: "Settings & Privacy", icon: Settings, path: ROUTES.SETTINGS, description: "Control your personal experience and connection preferences.", points: ["Choose light, dark or system appearance.", "Control whether other students can send new message requests.", "Existing accepted connections are not removed by disabling new requests."], action: "Open Settings", background: "#334155", accent: "#cbd5e1", adminOnly: false },
    { id: "admin-dashboard", title: "Admin Dashboard", icon: LayoutDashboard, path: ROUTES.ADMIN, description: "Administrators can monitor platform activity.", points: ["Review platform metrics, registration trends and department statistics."], action: "Open Dashboard", background: "#1e3a8a", accent: "#93c5fd", adminOnly: true },
    { id: "admin-users", title: "User Management", icon: ShieldCheck, path: ROUTES.ADMIN_USERS, description: "Administrators manage student account status.", points: ["Search and filter accounts, verify students and activate or deactivate accounts."], action: "Manage Users", background: "#164e63", accent: "#67e8f9", adminOnly: true },
    { id: "admin-reports", title: "Reports & Moderation", icon: Flag, path: ROUTES.ADMIN_REPORTS, description: "Administrators review reported content and accounts.", points: ["Inspect reports, resolve or dismiss them with notes.", "Resolving a report does not automatically delete the reported content."], action: "Review Reports", background: "#78350f", accent: "#fcd34d", adminOnly: true },
    { id: "admin-knowledge", title: "AI Knowledge Base", icon: Database, path: ROUTES.ADMIN_KNOWLEDGE, description: "Administrators maintain the university knowledge available to the assistant.", points: ["Upload PDFs and index approved university website URLs.", "Monitor source status and chunk counts, reindex or delete sources and synchronize community content."], action: "Manage Knowledge", background: "#064e3b", accent: "#6ee7b7", adminOnly: true }
];

function jumpTo(event, id) {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
}

export default function AboutPage() {
    const { user } = useAuth();
    const features = FEATURES.filter((feature) => !feature.adminOnly || user?.role === "admin");

    return (
        <div className="feature-page w-full space-y-6 text-slate-100" style={{ "--feature-deep": "#0b1425", "--feature-end": "#164e63", "--feature-accent": "#67e8f9" }}>
            <header className="rounded-3xl border border-cyan-300/25 bg-linear-to-br from-[#172554] via-[#164e63] to-[#064e3b] p-5 sm:p-9">
                <GraduationCap size={42} className="mb-4 text-cyan-200" aria-hidden="true" />
                <p className="mb-2 text-xs font-bold uppercase tracking-widest text-cyan-200">Your campus companion</p>
                <h1 className="text-3xl font-bold text-white sm:text-5xl">About CampusBridge</h1>
                <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-200">A university community that connects students, shares interview knowledge and supports career preparation through AI-powered tools. Explore the guide below to make the most of your CampusBridge experience.</p>
            </header>

            <nav id="feature-index" tabIndex={-1} aria-label="Feature index" className="scroll-mt-24 rounded-2xl border border-white/15 bg-[#111e32] p-4 sm:p-6">
                <h2 className="text-xl font-bold text-white">Explore all features</h2>
                <p className="mb-5 mt-1 text-sm text-slate-300">Choose a feature to jump to its guide.</p>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {features.map(({ id, title, icon: Icon, background, accent }) => (
                        <a key={id} href={`#${id}`} onClick={(event) => jumpTo(event, id)} className="flex min-w-0 items-center gap-3 rounded-xl border border-white/15 p-3 transition-colors hover:border-cyan-200" style={{ backgroundColor: background }}>
                            <Icon size={21} style={{ color: accent }} className="shrink-0" aria-hidden="true" />
                            <span className="min-w-0 flex-1 text-sm font-semibold text-white">{title}</span>
                            <ArrowDown size={16} className="shrink-0 text-slate-200" aria-hidden="true" />
                        </a>
                    ))}
                </div>
            </nav>

            {features.map(({ id, title, icon: Icon, path, description, points, action, background, accent }, index) => (
                <section key={id} id={id} tabIndex={-1} aria-labelledby={`${id}-heading`} className="scroll-mt-24 overflow-hidden rounded-2xl border border-white/15 bg-[#111e32]">
                    <div className="flex items-center gap-4 border-b border-white/10 p-4 sm:p-6" style={{ background: `linear-gradient(120deg, ${background}, #111e32)` }}>
                        <div className="rounded-xl bg-white/10 p-3"><Icon size={28} style={{ color: accent }} aria-hidden="true" /></div>
                        <div className="min-w-0">
                            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: accent }}>Feature {String(index + 1).padStart(2, "0")}</p>
                            <h2 id={`${id}-heading`} className="mt-1 text-xl font-bold text-white sm:text-2xl">{title}</h2>
                        </div>
                    </div>
                    <div className="space-y-4 p-4 sm:p-6">
                        <p className="leading-relaxed text-slate-200">{description}</p>
                        <h3 className="text-sm font-bold text-white">What you can do</h3>
                        <ul className="space-y-3">
                            {points.map((point) => <li key={point} className="flex items-start gap-3 text-sm leading-relaxed text-slate-300"><CheckCircle size={18} style={{ color: accent }} className="mt-0.5 shrink-0" aria-hidden="true" /><span>{point}</span></li>)}
                        </ul>
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                            <Link to={path} className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-4 py-3 text-sm font-bold text-white hover:brightness-125" style={{ backgroundColor: background }}>{action}<ArrowRight size={17} aria-hidden="true" /></Link>
                            <a href="#feature-index" onClick={(event) => jumpTo(event, "feature-index")} className="inline-flex items-center gap-2 rounded-lg px-2 py-2 text-sm text-cyan-200 hover:underline"><ArrowUp size={16} aria-hidden="true" /> Back to features</a>
                        </div>
                    </div>
                </section>
            ))}
        </div>
    );
}
