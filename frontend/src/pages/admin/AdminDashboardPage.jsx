import { LayoutDashboard, Users, UserCheck, UserX, ShieldCheck, BriefcaseBusiness, MessageCircle, CircleHelp, CheckCircle, Send, Clock, GraduationCap } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import Card from "../../components/ui/Card";
import { AdminQuery } from "../../components/admin/AdminControls";
import { getDashboard, getRegistrations, getDepartments, getModerationStats } from "../../services/admin.service";

const metricIcons = [Users, UserCheck, UserX, ShieldCheck, BriefcaseBusiness, MessageCircle, CircleHelp, MessageCircle, CheckCircle, MessageCircle, Send, Clock, GraduationCap, BriefcaseBusiness, CheckCircle];
const metricColors = ["blue", "green", "rose", "teal", "amber", "blue", "violet", "teal", "green", "blue", "violet", "amber", "rose", "teal", "green"];

function Metric({ label, value, index }) {
    const Icon = metricIcons[index];
    return <Card className={`admin-metric admin-metric-${metricColors[index]} p-4 sm:p-5`}><Icon size={23} aria-hidden="true"/><p className="mt-3 text-sm text-secondary">{label}</p><p className="mt-1 break-words text-2xl font-bold tabular-nums sm:text-3xl">{value}</p></Card>;
}

export default function AdminDashboardPage() {
    const dashboard = useQuery({ queryKey: ["admin", "dashboard"], queryFn: getDashboard });
    const registrations = useQuery({ queryKey: ["admin", "registrations"], queryFn: getRegistrations });
    const departments = useQuery({ queryKey: ["admin", "departments"], queryFn: getDepartments });
    const reports = useQuery({ queryKey: ["admin", "reportStats"], queryFn: getModerationStats });
    return <section className="space-y-6 feature-page admin-page admin-dashboard">
        <div className="admin-hero"><span className="admin-hero-icon"><LayoutDashboard size={30} aria-hidden="true" /></span><div><p className="admin-eyebrow">ADMINISTRATION</p><h1 className="text-2xl font-bold sm:text-3xl">Admin dashboard</h1><p className="text-sm text-secondary">CampusBridge platform overview</p></div></div>
        <AdminQuery query={dashboard}>{({ stats }) => <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[["Students",stats.users.totalStudents],["Active accounts",stats.users.activeStudents],["Inactive accounts",stats.users.inactiveStudents],["Verified students",stats.users.verifiedStudents],["Experiences",stats.experiences.totalExperiences],["Comments",stats.experiences.totalComments],["Questions",stats.community.totalQuestions],["Answers",stats.community.totalAnswers],["Solved questions",stats.community.solvedQuestions],["Conversations",stats.messaging.totalConversations],["Messages",stats.messaging.totalMessages],["Pending requests",stats.messaging.pendingRequests],["Seeking opportunities",stats.placements.not_placed],["Internships",stats.placements.internship],["Placed",stats.placements.placed]].map(([label,value], index) => <Metric key={label} label={label} value={value} index={index} />)}</div>}</AdminQuery>
        <AdminQuery query={reports}>{({ stats }) => <Link to="/admin/reports" className="block"><Card className="admin-moderation p-5"><p className="font-semibold">Moderation queue</p><p className="mt-2 text-2xl font-bold">{stats.pendingReports} pending reports</p><p className="text-sm text-secondary">{stats.resolvedReports} resolved · {stats.dismissedReports} dismissed</p></Card></Link>}</AdminQuery>
        <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-5"><h2 className="mb-4 font-semibold">Registrations — last six months</h2><AdminQuery query={registrations}>{({ analytics }) => <><div className="h-64 min-w-0"><ResponsiveContainer width="100%" height="100%"><BarChart data={analytics}><XAxis dataKey="label" tick={{fontSize:11,fill:"#cbd5e1"}}/><YAxis allowDecimals={false} tick={{fill:"#cbd5e1",fontSize:11}}/><Tooltip contentStyle={{background:"#102331",color:"#fff",border:"1px solid #64748b"}}/><Bar dataKey="registrations" fill="#38bdf8" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div><div className="grid grid-cols-2 gap-2 text-xs text-secondary">{analytics.map(item => <span key={item.label}>{item.label}: {item.registrations}</span>)}</div></>}</AdminQuery></Card>
            <Card className="p-5"><h2 className="mb-4 font-semibold">Students by department</h2><AdminQuery query={departments}>{({ departments: items }) => <div className="space-y-3">{items.length === 0 && <p className="text-secondary">No departments yet.</p>}{items.map(item => <div key={item.department}><div className="flex justify-between gap-2 text-sm"><span>{item.department}</span><span>{item.totalStudents}</span></div><div className="mt-1 h-2 rounded-full bg-surface-secondary"><div className="h-2 rounded-full bg-emerald-400" style={{width:`${100*item.totalStudents/Math.max(1,...items.map(x=>x.totalStudents))}%`}}/></div><p className="text-xs text-secondary">{item.activeStudents} active · {item.placedStudents} placed</p></div>)}</div>}</AdminQuery></Card>
        </div>
    </section>;
}
