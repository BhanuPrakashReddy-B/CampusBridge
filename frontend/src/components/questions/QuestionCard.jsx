import { Link } from "react-router-dom";
import { MessageCircle, Eye, ArrowUp, CheckCircle2 } from "lucide-react";
import Card from "../ui/Card";
import Avatar from "../ui/Avatar";
import Badge from "../ui/Badge";
import { QUESTION_CATEGORIES } from "../../constants/question.constants";

export default function QuestionCard({ question }) {
    const author = question.author;
    return <Card className="feature-content-card min-w-0 space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
                <Avatar name={author?.name ?? "Student"} src={author?.avatar} size="sm" />
                <div className="min-w-0 break-words text-sm">
                    {author?._id ? <Link className="font-semibold hover:text-primary-text" to={`/students/${author._id}`}>{author.name}</Link> : <span>Student</span>}
                    <p className="text-xs text-muted">{new Date(question.createdAt).toLocaleDateString()}</p>
                </div>
            </div>
            <Badge variant="community">{QUESTION_CATEGORIES[question.category] ?? question.category}</Badge>
        </div>
        <div className="space-y-2 break-words">
            <Link className="block text-lg font-bold hover:text-primary-text" to={`/questions/${question._id}`}>{question.title}</Link>
            <p className="line-clamp-3 whitespace-pre-wrap text-sm text-secondary">{question.description}</p>
        </div>
        <div className="flex flex-wrap gap-2">{(question.tags ?? []).map(tag => <Badge key={tag}>{tag}</Badge>)}</div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3 text-sm text-muted">
            <span className="flex items-center gap-1"><ArrowUp size={16} />{question.voteScore ?? 0} votes</span>
            <span className="flex items-center gap-1"><MessageCircle size={16} />{question.answersCount ?? 0} answers</span>
            <span className="flex items-center gap-1"><Eye size={16} />{question.views ?? 0} views</span>
            <Link className="ml-auto font-semibold text-primary-text" to={`/questions/${question._id}`}>Read discussion →</Link>{question.isSolved && <span className="flex items-center gap-1 text-success"><CheckCircle2 size={16} />Solved</span>}
        </div>
    </Card>;
}
