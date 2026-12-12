import { useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { FileText, UploadCloud, Sparkles, RotateCcw, BriefcaseBusiness, ShieldCheck, Target, ScanText, ChartNoAxesCombined, LoaderCircle, X } from "lucide-react";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import ResumeResults from "../../components/resume/ResumeResults";
import { analyzeResume, getResumeServiceStatus } from "../../services/resume.service";
import { getErrorMessage } from "../../utils/apiError";

const MAX_SIZE = 5 * 1024 * 1024;
const MAX_DESCRIPTION = 15000;

export default function ResumeAnalyzerPage() {
    const inputRef = useRef(null);
    const [file, setFile] = useState(null);
    const [jobDescription, setJobDescription] = useState("");
    const [useAI, setUseAI] = useState(false);
    const [error, setError] = useState("");
    const [dragging, setDragging] = useState(false);
    const status = useQuery({ queryKey: ["resume-service-status"], queryFn: getResumeServiceStatus, retry: false, staleTime: 30000 });
    const analysis = useMutation({ mutationFn: analyzeResume, retry: false });
    const busy = analysis.isPending;

    const selectFile = (selected) => {
        if (!selected || busy) return;
        analysis.reset();
        setFile(null);
        if (!selected.name.toLowerCase().endsWith(".pdf") || (selected.type && selected.type !== "application/pdf")) {
            setError("Please select a PDF file.");
        } else if (!selected.size || selected.size > MAX_SIZE) {
            setError("Choose a non-empty PDF no larger than 5 MB.");
        } else {
            setError("");
            setFile(selected);
        }
    };

    const submit = (event) => {
        event.preventDefault();
        if (busy) return;
        if (!file || !jobDescription.trim()) {
            setError("Upload a PDF and enter a job description.");
            return;
        }
        setError("");
        analysis.mutate({ file, jobDescription: jobDescription.trim(), useAI });
    };

    const reset = () => {
        setFile(null);
        setJobDescription("");
        setUseAI(false);
        setError("");
        analysis.reset();
        if (inputRef.current) inputRef.current.value = "";
    };

    return <section className="feature-page feature-resume mx-auto max-w-7xl space-y-6 min-w-0">
        <header className="resume-hero flex flex-wrap items-center justify-between gap-4 p-5 sm:p-8 rounded-2xl">
            <div className="max-w-2xl"><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-300"><ScanText size={18}/> Career intelligence</p><h1 className="mt-3 text-3xl sm:text-4xl font-bold">Build a stronger resume.</h1><p className="mt-2 text-secondary">Compare your resume with a target role and discover practical improvements.</p></div>
            <div className="text-sm"><p>{status.isPending ? "Checking AI service…" : status.isError ? "AI service unavailable" : "AI service reachable"}</p><Button size="sm" variant="outline" disabled={status.isFetching} onClick={() => status.refetch()}>Check again</Button></div>
        </header>
        <div className="grid gap-3 sm:grid-cols-3">{[{icon:FileText,title:"01 · Upload",text:"PDF resume"},{icon:Target,title:"02 · Compare",text:"Target job description"},{icon:ChartNoAxesCombined,title:"03 · Improve",text:"Match and feedback"}].map(({icon:Icon,title,text}) => <div key={title} className="resume-step flex items-center gap-3"><Icon size={24} className="text-emerald-300"/><div><p className="font-bold">{title}</p><p className="text-xs text-secondary">{text}</p></div></div>)}</div>
        <Card className="p-4 sm:p-6 resume-form">
            <form onSubmit={submit} className="space-y-5">
                <div className="grid gap-5 lg:grid-cols-2">
                    <div className="space-y-3 min-w-0">
                        <h2 className="feature-section-heading"><FileText size={20}/> Upload resume</h2>
                        <input ref={inputRef} type="file" accept="application/pdf,.pdf" className="hidden" disabled={busy} onChange={event => { selectFile(event.target.files?.[0]); event.target.value = ""; }} />
                        <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} onDragOver={event => { event.preventDefault(); if (!busy) setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); selectFile(event.dataTransfer.files?.[0]); }} className={`w-full min-h-64 rounded-2xl border-2 border-dashed p-5 flex flex-col items-center justify-center gap-3 text-center ${dragging ? "border-emerald-300 bg-emerald-500/15" : "border-emerald-300/40 resume-drop"}`}>
                            {file ? <FileText size={36} className="text-primary-text" /> : <UploadCloud size={36} className="text-primary-text" />}
                            <span className="font-medium break-all">{file ? file.name : "Choose or drop a PDF resume"}</span>
                            <span className="text-sm text-muted">{file ? `${(file.size / 1024).toFixed(1)} KB · Click to replace` : "PDF only · Maximum 5 MB"}</span>
                        </button>
                        {file && <Button size="sm" variant="outline" leftIcon={X} disabled={busy} onClick={() => { setFile(null); analysis.reset(); }}>Remove file</Button>}
                    </div>
                    <div className="space-y-3 min-w-0">
                        <label htmlFor="resume-jd" className="feature-section-heading"><BriefcaseBusiness size={20}/> Job description</label>
                        <textarea id="resume-jd" value={jobDescription} disabled={busy} maxLength={MAX_DESCRIPTION} onChange={event => { setJobDescription(event.target.value); analysis.reset(); }} placeholder="Paste the responsibilities, required skills and qualifications…" className="w-full min-h-64 rounded-xl border border-border resume-input p-3 text-sm resize-y focus:outline-emerald-300" />
                        <p className="text-xs text-muted text-right">{jobDescription.length}/{MAX_DESCRIPTION}</p>
                    </div>
                </div>
                <label className="flex items-start gap-3 rounded-xl resume-ai-option p-4 cursor-pointer">
                    <input type="checkbox" checked={useAI} disabled={busy} onChange={event => { setUseAI(event.target.checked); analysis.reset(); }} className="mt-1 accent-emerald-500" />
                    <span><span className="block font-semibold">Include Gemini suggestions</span><span className="text-sm text-muted">Optional. Analysis metrics may be sent to Gemini for additional feedback.</span></span>
                </label>
                {(error || analysis.isError) && <p role="alert" className="text-sm text-danger">{error || getErrorMessage(analysis.error)}</p>}
                <div className="flex flex-wrap gap-3 items-center">
                    <Button type="submit" loading={busy} disabled={!file || !jobDescription.trim()} leftIcon={Sparkles} className="resume-submit flex-1 sm:flex-none">{busy ? "Analyzing resume…" : "Analyze resume"}</Button>
                    <Button variant="outline" disabled={busy} onClick={reset} leftIcon={RotateCcw}>Reset</Button>
                </div>
                {analysis.isSuccess && analysis.data?.analysis && <a href="#resume-results" className="inline-flex items-center gap-2 text-emerald-300 underline"><ChartNoAxesCombined size={18}/> View analysis results</a>}
                {busy && <p role="status" className="resume-step flex items-center gap-3 text-sm"><LoaderCircle size={22} className="animate-spin shrink-0"/>Extracting text, comparing skills and embeddings, and preparing feedback. The first run may take longer.</p>}
                <p className="text-xs text-muted flex items-start gap-2"><ShieldCheck size={17} className="shrink-0"/>Upload only a resume you are authorized to share. Results are displayed for this session; this page does not save analysis history.</p>
            </form>
        </Card>
        {analysis.isSuccess && analysis.data?.analysis && <div id="resume-results"><ResumeResults result={analysis.data} /></div>}
    </section>;
}
