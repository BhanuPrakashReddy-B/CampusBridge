import { ShieldAlert } from "lucide-react";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { AdminQuery, AdminSelect, AdminPagination } from "../../components/admin/AdminControls";
import { getReports, getReport, reviewReport } from "../../services/admin.service";
import { getErrorMessage } from "../../utils/apiError";

const options = values => [{value:"",label:"All"},...values.map(value=>({value,label:value.replaceAll("_"," ")}))];

export default function AdminReportsPage() {
    const [filters,setFilters] = useState({status:"pending",targetType:"",reason:""});
    const [page,setPage] = useState(1);
    const [selected,setSelected] = useState(null);
    const [note,setNote] = useState("");
    const client = useQueryClient();
    const query = useQuery({queryKey:["admin","reports",filters,page],queryFn:()=>getReports({...Object.fromEntries(Object.entries(filters).filter(([,v])=>v!=="")),page,limit:10})});
    const detail = useQuery({queryKey:["admin","report",selected],queryFn:()=>getReport(selected),enabled:!!selected});
    const action = useMutation({mutationFn:({id,status,adminNote})=>reviewReport(id,{status,adminNote}),onSuccess:()=>{toast.success("Report reviewed");setNote("");client.invalidateQueries({queryKey:["admin"]});},onError:error=>toast.error(getErrorMessage(error))});
    const change = (key,value)=>{setFilters(old=>({...old,[key]:value}));setPage(1);setSelected(null);setNote("");};
    return <section className="space-y-5 feature-page admin-page admin-reports"><div className="admin-hero"><span className="admin-hero-icon"><ShieldAlert size={30} aria-hidden="true" /></span><div><p className="admin-eyebrow">ADMINISTRATION</p><h1 className="text-2xl font-bold sm:text-3xl">Reports & moderation</h1><p className="text-sm text-secondary">Review community reports. Resolving a report does not automatically remove content or suspend accounts.</p></div></div>
        <Card className="grid gap-3 p-4 sm:grid-cols-3">{[["status","Status",["pending","resolved","dismissed"]],["targetType","Content type",["Experience","Question","Answer","Comment","User"]],["reason","Reason",["spam","harassment","inappropriate_content","false_information","privacy_violation","impersonation","other"]]].map(([key,label,values])=><AdminSelect key={key} label={label} value={filters[key]} onChange={v=>change(key,v)} options={options(values)}/>)}</Card>
        {selected && <Card className="space-y-4 p-5"><div className="flex justify-between"><h2 className="font-bold">Report details</h2><Button size="sm" variant="ghost" onClick={()=>{setSelected(null);setNote("");}}>Close</Button></div><AdminQuery query={detail}>{({report,target,targetExists,relatedReportsCount,pendingReportsCount})=><><p className="font-semibold">{report.targetType} · {report.reason.replaceAll("_"," ")} · {report.status}</p><p className="whitespace-pre-wrap break-words text-sm">{report.description || "No additional description"}</p><p className="text-sm text-secondary">Reported by {report.reporter?.name || "Unavailable"} · Reported user: {report.reportedUser?.name || "Unavailable"}</p><p className="text-sm">{relatedReportsCount} related reports · {pendingReportsCount} pending</p><div className="rounded-xl border border-border bg-surface-secondary p-4"><h3 className="mb-2 font-semibold">Reported content</h3>{targetExists && target ? <><p className="font-medium break-words">{target.title || target.name || report.targetType}</p><p className="whitespace-pre-wrap break-words text-sm">{target.description || target.content || target.bio || "No text available"}</p><p className="text-xs text-secondary break-all">ID: {report.targetId}</p></>:<p>Content no longer exists.</p>}</div>{report.status==="pending"?<><label className="block text-sm font-medium">Moderation note (10–2,000 characters)<textarea className="mt-2 w-full rounded-xl border border-border bg-surface p-3" rows={4} maxLength={2000} value={note} onChange={e=>setNote(e.target.value)}/></label><div className="flex flex-wrap gap-2">{["resolved","dismissed"].map(status=><Button key={status} variant={status==="resolved"?"primary":"outline"} disabled={action.isPending||note.trim().length<10} onClick={()=>{if(window.confirm(`Mark this report as ${status}?`))action.mutate({id:report._id,status,adminNote:note.trim()});}}>{status==="resolved"?"Resolve report":"Dismiss report"}</Button>)}</div></>:<p className="whitespace-pre-wrap break-words text-sm">Reviewed by {report.reviewedBy?.name || "Unavailable"}: {report.adminNote}</p>}</>}</AdminQuery></Card>}
        <AdminQuery query={query}>{data=><><p className="text-sm text-secondary">{data.pagination.totalReports} reports</p>{!data.reports.length&&<Card className="p-6">No matching reports.</Card>}{data.reports.map(report=><Card key={report._id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div className="min-w-0"><p className="font-semibold">{report.targetType} · {report.reason.replaceAll("_"," ")}</p><p className="text-sm text-secondary">{report.status} · {new Date(report.createdAt).toLocaleDateString()}</p><p className="text-sm break-words">Reported by {report.reporter?.name || "Unavailable"}</p></div><Button variant="outline" size="sm" onClick={()=>{setSelected(report._id);setNote("");}}>Review details</Button></Card>)}<AdminPagination page={page} setPage={setPage} pagination={data.pagination}/></>}</AdminQuery>
    </section>;
}
