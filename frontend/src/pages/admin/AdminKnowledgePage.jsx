import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Database, FileText, Globe, RefreshCw, Trash2, Upload } from "lucide-react";
import toast from "react-hot-toast";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Badge from "../../components/ui/Badge";
import { AdminQuery, AdminSelect, AdminPagination } from "../../components/admin/AdminControls";
import { getErrorMessage } from "../../utils/apiError";
import { getKnowledgeStats, getKnowledgeSources, uploadKnowledgePDF, addKnowledgeWebsite, reindexKnowledgeSource, deleteKnowledgeSource, syncKnowledge } from "../../services/knowledge.service";

const label = value => value.replaceAll("_", " ");
const options = values => [{ value: "", label: "All" }, ...values.map(value => ({ value, label: label(value) }))];
const types = ["interview_experience", "community_question", "community_answer"];
const busyStatuses = ["pending", "indexing", "deleting"];
const count = value => Number.isFinite(value) ? value.toLocaleString() : "—";

export default function AdminKnowledgePage() {
    const client = useQueryClient();
    const fileInput = useRef(null);
    const [mode, setMode] = useState("pdf");
    const [file, setFile] = useState(null);
    const [title, setTitle] = useState("");
    const [url, setUrl] = useState("");
    const [sourceType, setSourceType] = useState("");
    const [status, setStatus] = useState("");
    const [page, setPage] = useState(1);
    const [syncType, setSyncType] = useState(types[0]);
    const [syncResult, setSyncResult] = useState(null);
    const stats = useQuery({ queryKey: ["admin", "knowledge", "stats"], queryFn: getKnowledgeStats, retry: false });
    const sources = useQuery({ queryKey: ["admin", "knowledge", "sources", sourceType, status, page], queryFn: () => getKnowledgeSources({ page, limit: 10, ...(sourceType && { sourceType }), ...(status && { status }) }), refetchInterval: 15000 });
    const action = useMutation({
        mutationFn: ({ kind, ...data }) => {
            if (kind === "pdf") return uploadKnowledgePDF(data.file, data.title);
            if (kind === "website") return addKnowledgeWebsite(data.payload);
            if (kind === "reindex") return reindexKnowledgeSource(data.id);
            if (kind === "delete") return deleteKnowledgeSource(data.id);
            return syncKnowledge(data.payload);
        },
        onSuccess: (result, variables) => {
            if (result.success) toast.success(result.message || "Operation completed");
            else toast.error(result.message || "Operation completed with failures");
            if (["pdf", "website"].includes(variables.kind) && result.source) {
                setFile(null); setTitle(""); setUrl(""); setPage(1); setStatus(""); setSourceType("");
                if (fileInput.current) fileInput.current.value = "";
            }
            if (variables.kind === "sync") setSyncResult(result.data);
        },
        onError: error => toast.error(getErrorMessage(error)),
        onSettled: () => client.invalidateQueries({ queryKey: ["admin", "knowledge"] })
    });
    const busy = action.isPending;

    const submit = event => {
        event.preventDefault();
        if (busy) return;
        if (mode === "pdf") {
            if (!file || !file.name.toLowerCase().endsWith(".pdf") || file.size === 0 || file.size > 20 * 1024 * 1024) return toast.error("Choose a nonempty PDF up to 20 MB");
            action.mutate({ kind: "pdf", file, title: title.trim() });
        } else {
            try {
                const parsed = new URL(url.trim());
                if (parsed.protocol !== "https:" || parsed.username || parsed.password) throw new Error();
            } catch { return toast.error("Enter a valid HTTPS university URL"); }
            action.mutate({ kind: "website", payload: { url: url.trim(), ...(title.trim() && { title: title.trim() }) } });
        }
    };
    const synchronize = cursor => action.mutate({ kind: "sync", payload: { sourceType: syncType, limit: 20, ...(cursor && { cursor }) } });
    const batch = syncResult?.results?.find(item => item.sourceType === syncType);

    return <section className="space-y-6 feature-page admin-page admin-knowledge">
        <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="admin-hero"><span className="admin-hero-icon"><Database size={30} aria-hidden="true" /></span><div><p className="admin-eyebrow">ADMINISTRATION</p><h1 className="text-2xl font-bold sm:text-3xl">AI Knowledge Base</h1><p className="text-sm text-secondary">Manage the university and community information used by the AI Assistant.</p></div></div>
            <Button variant="outline" leftIcon={RefreshCw} onClick={() => client.invalidateQueries({ queryKey: ["admin", "knowledge"] })}>Refresh</Button>
        </div>
        <AdminQuery query={stats}>{({ data }) => <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[["University sources", data.summary.totalSources], ["Indexed sources", data.summary.indexedSources], ["Failed sources", data.summary.failedSources], ["Vector chunks", data.vectorStats.total_chunks]].map(([name, value]) => <Card key={name} className="p-4"><Database className="mb-2 text-primary-text" size={20}/><p className="text-sm text-secondary">{name}</p><p className="text-2xl font-bold">{count(value)}</p></Card>)}</div>
            <Card className="space-y-2 p-4"><h2 className="font-bold">Vector database</h2><p className="break-all text-sm text-secondary">Collection: {data.vectorStats.collection_name}</p><p className="break-all text-sm">{data.vectorStats.embedding_model} · {data.vectorStats.embedding_dimension} dimensions · {data.vectorStats.distance_metric}</p><div className="flex flex-wrap gap-2">{Object.entries(data.vectorStats.chunks_by_source_group || {}).map(([key,value]) => <Badge key={key} variant="info">{label(key)}: {count(value)} chunks</Badge>)}</div></Card>
        </>}</AdminQuery>
        <div className="grid gap-4 lg:grid-cols-2">
            <Card className="space-y-4 p-5"><h2 className="text-lg font-bold">Add university source</h2><div className="flex flex-wrap gap-2"><Button disabled={busy} variant={mode === "pdf" ? "primary" : "outline"} leftIcon={FileText} onClick={() => setMode("pdf")}>PDF</Button><Button disabled={busy} variant={mode === "website" ? "primary" : "outline"} leftIcon={Globe} onClick={() => setMode("website")}>Website</Button></div>
                <form onSubmit={submit} className="space-y-4"><Input label="Title (optional)" maxLength={300} value={title} disabled={busy} onChange={e => setTitle(e.target.value)}/>
                    {mode === "pdf" ? <label className="block space-y-2 text-sm"><span>PDF file (maximum 20 MB)</span><input ref={fileInput} type="file" accept=".pdf,application/pdf" required disabled={busy} onChange={e => setFile(e.target.files?.[0] || null)} className="block w-full rounded-xl border border-border p-3"/></label> : <Input label="University HTTPS URL" type="url" required maxLength={2048} value={url} disabled={busy} onChange={e => setUrl(e.target.value)} helperText="Use a supported university domain; backend restrictions apply."/>}
                    <Button type="submit" disabled={busy} leftIcon={Upload} fullWidth>{mode === "pdf" ? "Upload and index" : "Add and index website"}</Button>
                </form>
            </Card>
            <Card className="space-y-4 p-5"><h2 className="text-lg font-bold">Community synchronization</h2><p className="text-sm text-secondary">Manually index community records in batches of 20. The backend also refreshes authorized community knowledge before chatbot requests.</p><fieldset disabled={busy}><AdminSelect label="Source type" value={syncType} onChange={v => { setSyncType(v); setSyncResult(null); }} options={types.map(value => ({ value, label: label(value) }))}/></fieldset><Button disabled={busy} leftIcon={RefreshCw} onClick={() => synchronize(null)}>Start synchronization</Button>
                {batch && <div className="space-y-2 rounded-xl bg-surface-secondary p-3 text-sm"><p>Last batch: {batch.processed} processed · {batch.failed} failed · {batch.received} received</p><p>{batch.added} added · {batch.updated} updated · {batch.retained} retained</p>{batch.failed > 0 && <p className="text-danger">Some records failed. Restart synchronization to retry.</p>}{batch.hasMore && batch.nextCursor ? <Button size="sm" disabled={busy || batch.failed > 0} onClick={() => synchronize(batch.nextCursor)}>Sync next batch</Button> : <p>No further batch reported.</p>}</div>}
            </Card>
        </div>
        {busy && <p role="status" className="rounded-xl border border-border bg-surface p-4 text-sm">Processing knowledge operation. This may take several minutes. Please wait before submitting another request.</p>}
        <Card className="grid gap-3 p-4 sm:grid-cols-2"><AdminSelect label="Source type" value={sourceType} onChange={v => { setSourceType(v); setPage(1); }} options={options(["university_pdf", "university_website"])}/><AdminSelect label="Indexing status" value={status} onChange={v => { setStatus(v); setPage(1); }} options={options(["pending", "indexing", "indexed", "failed", "deleting", "deletion_failed"])}/></Card>
        <h2 className="text-xl font-bold">Knowledge sources</h2>
        <AdminQuery query={sources}>{data => <><p className="text-sm text-secondary">{data.pagination.total} sources</p>{!data.sources.length && <Card className="p-6">No matching knowledge sources.</Card>}{data.sources.map(source => <Card key={source._id} className="space-y-3 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0 flex-1"><h3 className="break-words font-semibold">{source.title}</h3><p className="break-all text-sm text-secondary">{source.filename || source.url}</p></div><Badge variant={source.status === "indexed" ? "success" : ["failed", "deletion_failed"].includes(source.status) ? "danger" : "warning"}>{label(source.status)}</Badge></div><p className="text-sm text-secondary">{count(source.chunkCount)} chunks · {count(source.indexingAttempts)} indexing attempts{source.lastIndexedAt && ` · Indexed ${new Date(source.lastIndexedAt).toLocaleString()}`}</p>{source.errorMessage && <p className="break-words text-sm text-danger">{source.errorMessage}</p>}<div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" leftIcon={RefreshCw} disabled={busy || busyStatuses.includes(source.status) || source.status === "deletion_failed"} onClick={() => { if (window.confirm("Reindex this knowledge source?")) action.mutate({ kind: "reindex", id: source._id }); }}>Reindex</Button><Button size="sm" variant="danger" leftIcon={Trash2} disabled={busy || busyStatuses.includes(source.status)} onClick={() => { if (window.confirm("Delete this source and its indexed knowledge?")) action.mutate({ kind: "delete", id: source._id }); }}>Delete</Button></div></Card>)}<AdminPagination page={page} setPage={setPage} pagination={{ ...data.pagination, hasNextPage: data.pagination.hasMore }}/></>}</AdminQuery>
    </section>;
}
