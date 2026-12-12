import { ArrowLeft, BriefcaseBusiness as DetailIcon } from "lucide-react";
import { useEffect } from "react";
import { Link, useParams, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useExperience, useDeleteExperience } from "../../hooks/useExperiences";
import { getErrorMessage } from "../../utils/apiError";
import { OPPORTUNITY_TYPES, INTERVIEW_TYPES, DIFFICULTY_CONFIG, RESULT_CONFIG } from "../../constants/experience.constants";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Avatar from "../../components/ui/Avatar";
import Spinner from "../../components/ui/Spinner";
import ErrorState from "../../components/common/ErrorState";
import ReportDialog from "../../components/common/ReportDialog";
import ExperienceActions from "../../components/experiences/ExperienceActions";
import InterviewTimeline from "../../components/experiences/InterviewTimeline";
import ExperienceAttachments from "../../components/experiences/ExperienceAttachments";
import CommentSection from "../../components/experiences/CommentSection";
export default function ExperienceDetailsPage() {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const { hash } = useLocation();
    const query = useExperience(id);
    const deletion = useDeleteExperience();
    const experience = query.data;
    useEffect(() => { if (experience && hash === "#comments") document.getElementById("comments")?.scrollIntoView({ block: "start" }); }, [id, hash, Boolean(experience)]); // eslint-disable-line react-hooks/exhaustive-deps
    if (query.isPending) return <Spinner />;
    if (query.isError) return <ErrorState message={getErrorMessage(query.error)} onRetry={query.refetch} />;
    const own = String(experience.author?._id ?? experience.author) === String(user?._id ?? user?.id);
    const remove = async () => { if (!window.confirm("Delete this interview experience permanently?")) return; try { await deletion.mutateAsync(id); navigate("/experiences", { replace: true }); } catch { /* Mutation displays error. */ } };
    return <section className="feature-page feature-career-detail mx-auto min-w-0 max-w-3xl space-y-5"><Link to="/experiences" className="feature-back"><ArrowLeft size={17} />Back to experiences</Link><Card className="space-y-4 p-4 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><Link to={`/students/${experience.author?._id}`} className="flex min-w-0 items-center gap-3"><Avatar name={experience.author?.name} src={experience.author?.avatar} /><span className="break-words font-semibold">{experience.author?.name ?? "Student"}</span></Link><div className="flex flex-wrap gap-2">{own ? <><Link to={`/experiences/${id}/edit`} className="rounded-xl border border-border px-3 py-2 text-sm font-semibold">Edit</Link><Button size="sm" variant="danger" loading={deletion.isPending} onClick={remove}>Delete</Button></> : <ReportDialog targetType="Experience" targetId={id} />}</div></div><p className="font-semibold text-primary-text">{experience.company} · {experience.jobRole}</p><div className="feature-detail-label"><DetailIcon size={19} /> Interview story</div><h1 className="break-words text-2xl font-extrabold sm:text-3xl">{experience.title}</h1><div className="flex flex-wrap gap-2"><Badge>{OPPORTUNITY_TYPES[experience.opportunityType]}</Badge><Badge>{INTERVIEW_TYPES[experience.interviewType]}</Badge><Badge variant={DIFFICULTY_CONFIG[experience.difficulty]?.variant}>{DIFFICULTY_CONFIG[experience.difficulty]?.label}</Badge><Badge variant={RESULT_CONFIG[experience.result]?.variant}>{RESULT_CONFIG[experience.result]?.label}</Badge></div><p className="text-sm text-muted">Interview date: {new Date(experience.interviewDate).toLocaleDateString()}</p><h2 className="text-lg font-bold">Overall experience</h2><p className="whitespace-pre-wrap break-words">{experience.description}</p><ExperienceActions experience={experience} /></Card><InterviewTimeline rounds={experience.rounds} /><Card className="space-y-3 p-4 sm:p-6"><h2 className="text-xl font-bold">Preparation and skills</h2><p className="whitespace-pre-wrap break-words">{experience.preparationTips || "No preparation tips provided."}</p><div className="flex flex-wrap gap-2">{experience.tags?.map(tag => <Badge key={tag}>{tag}</Badge>)}</div></Card><ExperienceAttachments experience={experience} own={own} /><CommentSection experienceId={id} /></section>;
}
