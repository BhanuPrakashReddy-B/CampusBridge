import { ArrowLeft, MessagesSquare as DetailIcon } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useQuestion, useDeleteQuestion } from "../../hooks/useQuestions";
import { useVoteQuestion } from "../../hooks/useAnswers";
import { QUESTION_CATEGORIES } from "../../constants/question.constants";
import { getErrorMessage } from "../../utils/apiError";
import Card from "../../components/ui/Card";
import Avatar from "../../components/ui/Avatar";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Spinner from "../../components/ui/Spinner";
import ErrorState from "../../components/common/ErrorState";
import ReportDialog from "../../components/common/ReportDialog";
import VoteControls from "../../components/questions/VoteControls";
import AnswerSection from "../../components/questions/AnswerSection";
export default function QuestionDetailsPage() {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const query = useQuestion(id);
    const vote = useVoteQuestion();
    const deletion = useDeleteQuestion();
    if (query.isPending) return <Spinner/>;
    if (query.isError) return <ErrorState message={getErrorMessage(query.error)} onRetry={query.refetch}/>;
    const question = query.data;
    const own = String(question.author?._id ?? question.author) === String(user?._id ?? user?.id);
    const remove = async () => { if (!window.confirm("Delete this question and its answers permanently?")) return; try { await deletion.mutateAsync(id); navigate("/questions", {replace:true}); } catch { /* Mutation displays error. */ } };
    return <section className="feature-page feature-community-detail mx-auto min-w-0 max-w-4xl space-y-5"><Link to="/questions" className="feature-back"><ArrowLeft size={17} />Back to Community Q&A</Link>
        <Card className="min-w-0 space-y-4 p-4 sm:p-6"><div className="flex flex-wrap items-center gap-2"><Badge variant="community">{QUESTION_CATEGORIES[question.category] ?? question.category}</Badge><Badge variant={question.isSolved ? "success" : "default"}>{question.isSolved ? "Solved" : "Unsolved"}</Badge></div><div className="feature-detail-label"><DetailIcon size={19} /> Community discussion</div><h1 className="break-words text-2xl font-bold sm:text-3xl">{question.title}</h1><div className="flex min-w-0 items-center gap-2"><Avatar name={question.author?.name ?? "Student"} src={question.author?.avatar} size="sm"/><div className="min-w-0 break-words text-sm">{question.author?._id ? <Link to={`/students/${question.author._id}`} className="font-semibold">{question.author.name}</Link> : "Student"}<p className="text-xs text-muted">{new Date(question.createdAt).toLocaleDateString()} · {question.views ?? 0} views{question.isEdited ? " · Edited" : ""}</p></div></div><p className="whitespace-pre-wrap break-words leading-relaxed">{question.description}</p><div className="flex flex-wrap gap-2">{(question.tags ?? []).map(tag => <Badge key={tag}>{tag}</Badge>)}</div><div className="flex flex-wrap items-center gap-2 border-t border-border pt-4"><VoteControls score={question.voteScore} userVote={question.userVote} disabled={own || vote.isPending || deletion.isPending} onVote={value => vote.mutate({id,value})}/>{own && <Link className="rounded-xl border border-border px-3 py-2 text-sm" to={`/questions/${id}/edit`}>Edit</Link>}{(own || user?.role === "admin") && <Button size="sm" variant="ghost" loading={deletion.isPending} onClick={remove}>Delete</Button>}{!own && <ReportDialog targetType="Question" targetId={id}/>}</div></Card>
        <AnswerSection key={id} question={question} user={user} questionOwner={own}/>
    </section>;
}
