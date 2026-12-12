import { Target, Brain, ListChecks, CheckCircle, AlertCircle, PlusCircle, Sparkles, ChartNoAxesCombined } from "lucide-react";
import Card from "../ui/Card";

const formatScore = (value) => Number.isFinite(value) ? `${value.toFixed(1)}%` : "Not available";
const label = (value) => String(value ?? "").replaceAll("_", " ");

function Score({ title, value, icon: Icon, tone }) {
    return <Card className={`p-5 resume-metric ${tone}`}>
        <Icon size={25} className="mb-3"/><p className="text-sm text-secondary">{title}</p>
        <p className="my-2 text-3xl font-bold">{formatScore(value)}</p>
        {Number.isFinite(value) && <div className="h-2 rounded-full bg-surface-secondary overflow-hidden">
            <div className="h-full rounded-full bg-current" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
        </div>}
    </Card>;
}

function SkillGroup({ title, items = [], color, icon: Icon }) {
    return <Card className="p-5 min-w-0">
        <h3 className="font-semibold mb-3 flex items-center gap-2"><Icon size={20}/>{title} ({items.length})</h3>
        <div className="flex flex-wrap gap-2">
            {items.length ? items.map(item => <span key={item} className={`rounded-lg px-3 py-1 text-sm break-all ${color}`}>{item}</span>) : <p className="text-sm text-muted">None detected.</p>}
        </div>
    </Card>;
}

function FeedbackList({ title, items = [] }) {
    return <div className="space-y-2">
        <h3 className="font-semibold">{title}</h3>
        {items.length ? <ul className="list-disc pl-5 space-y-2 text-sm text-secondary">{items.map((item, index) => <li key={index}>{item}</li>)}</ul> : <p className="text-sm text-muted">No items reported.</p>}
    </div>;
}

export default function ResumeResults({ result }) {
    const { scoring, skills, semantic_similarity: semantic, completeness, feedback } = result.analysis;
    const ai = feedback.ai_feedback;
    return <section className="space-y-5" aria-label="Resume analysis results">
        <Card className="p-5 sm:p-7 resume-overall text-white">
            <div className="flex flex-wrap items-center gap-5"><div className="resume-ring" style={{ "--score": Number.isFinite(scoring.overall_score) ? Math.max(0, Math.min(100, scoring.overall_score)) : 0 }}><span>{formatScore(scoring.overall_score)}</span></div><div className="flex-1 min-w-0"><ChartNoAxesCombined size={25} className="text-emerald-300 mb-2"/>
            <p className="text-sm opacity-80 break-all">{result.resume?.filename}</p>
            <h2 className="text-2xl font-bold mt-2">Overall match: {formatScore(scoring.overall_score)}</h2>
            <p className="capitalize mt-1">{label(scoring.match_level)}</p>
            <p className="text-sm mt-3 opacity-90">A heuristic job-description match, not an ATS pass score or hiring probability.</p></div></div>
        </Card>
        <div className="grid gap-4 sm:grid-cols-3">
            <Score title="Skill match" icon={Target} tone="resume-metric-green" value={scoring.component_scores.skill_match} />
            <Score title="Semantic similarity" icon={Brain} tone="resume-metric-blue" value={semantic.semantic_similarity_score} />
            <Score title="Resume completeness" icon={ListChecks} tone="resume-metric-gold" value={completeness.completeness_score} />
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
            <SkillGroup title="Matched skills" icon={CheckCircle} items={skills.matched_skills} color="bg-success-soft text-success" />
            <SkillGroup title="Missing skills" icon={AlertCircle} items={skills.missing_skills} color="bg-warning-soft text-warning" />
            <SkillGroup title="Additional skills" icon={PlusCircle} items={skills.additional_skills} color="bg-primary-soft text-primary-text" />
        </div>
        {skills.warnings?.length > 0 && <Card className="p-4"><FeedbackList title="Skill detection notes" items={skills.warnings} /></Card>}
        <Card className="p-5 space-y-4">
            <h2 className="text-lg font-bold flex items-center gap-2"><ListChecks className="text-sky-300" size={22}/> Resume sections</h2>
            <div className="grid gap-3 sm:grid-cols-2">
                <FeedbackList title="Detected" items={completeness.present_sections.map(label)} />
                <FeedbackList title="Not detected" items={completeness.missing_sections.map(label)} />
            </div>
        </Card>
        <Card className="p-5 space-y-5">
            <h2 className="text-lg font-bold flex items-center gap-2"><Target className="text-emerald-300" size={22}/> Improvement feedback</h2>
            <FeedbackList title="Strengths" items={feedback.strengths} />
            <FeedbackList title="Weaknesses" items={feedback.weaknesses} />
            <FeedbackList title="Recommendations" items={feedback.recommendations} />
        </Card>
        <Card className="p-5 space-y-4 resume-ai-option">
            <h2 className="text-lg font-bold flex items-center gap-2 text-sky-200"><Sparkles size={22}/> Generative AI suggestions</h2>
            {feedback.ai_generated && ai ? <>
                <p className="text-sm text-secondary">{ai.summary}</p>
                <FeedbackList title="Recommendations" items={ai.recommendations} />
                <FeedbackList title="Learning priorities" items={ai.learning_priorities} />
                <p className="text-xs text-muted">Model: {ai.model}{ai.fallback_model_used ? " (fallback)" : ""}</p>
            </> : <p className="text-sm text-muted">{feedback.ai_status === "disabled" ? "Generative AI suggestions were disabled." : "AI suggestions are unavailable. Local analysis is still available above."}</p>}
        </Card>
        <p className="text-xs text-muted">Skill and section detection may miss relevant information. Only add skills and experience you genuinely have.</p>
    </section>;
}
