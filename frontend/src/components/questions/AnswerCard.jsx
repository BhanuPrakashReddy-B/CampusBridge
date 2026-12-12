import { useState } from "react";
import { Link } from "react-router-dom";
import Card from "../ui/Card";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import Badge from "../ui/Badge";
import ReportDialog from "../common/ReportDialog";
import VoteControls from "./VoteControls";
import AnswerForm from "./AnswerForm";
import { useVoteAnswer, useUpdateAnswer, useDeleteAnswer } from "../../hooks/useAnswers";
export default function AnswerCard({ answer, questionId, user, questionOwner, acceptance, onDeleted }) {
    const [editing, setEditing] = useState(false);
    const vote = useVoteAnswer();
    const update = useUpdateAnswer();
    const deletion = useDeleteAnswer();
    const own = String(answer.author?._id ?? answer.author) === String(user?._id ?? user?.id);
    const args = { id: questionId, answerId: answer._id };
    const busy = vote.isPending || update.isPending || deletion.isPending || acceptance.isPending;
    const remove = async () => {
        if (!window.confirm("Delete this answer permanently?")) return;
        try { await deletion.mutateAsync(args); onDeleted(); } catch { /* Mutation displays error. */ }
    };
    return <Card id={`answer-${answer._id}`} className="feature-content-card min-w-0 scroll-mt-24 space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-2"><Avatar name={answer.author?.name ?? "Student"} src={answer.author?.avatar} size="sm"/><div className="min-w-0 break-words text-sm">{answer.author?._id ? <Link to={`/students/${answer.author._id}`} className="font-semibold hover:text-primary-text">{answer.author.name}</Link> : "Student"}<p className="text-xs text-muted">{new Date(answer.createdAt).toLocaleDateString()}{answer.isEdited ? " · Edited" : ""}</p></div></div>{answer.isAccepted && <Badge variant="success">Accepted answer</Badge>}</div>
        {editing ? <AnswerForm initialContent={answer.content} saving={update.isPending} onCancel={() => setEditing(false)} onSave={async content => { await update.mutateAsync({...args, content}); setEditing(false); }}/> : <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{answer.content}</p>}
        <div className="flex flex-wrap items-center gap-2"><VoteControls score={answer.voteScore} userVote={answer.userVote} disabled={own || busy} onVote={value => vote.mutate({...args,value})}/>{questionOwner && <Button size="sm" variant={answer.isAccepted ? "outline" : "success"} disabled={busy} onClick={() => acceptance.mutate({...args, accepted: answer.isAccepted})}>{answer.isAccepted ? "Unaccept" : "Accept answer"}</Button>}{own && !editing && <Button size="sm" variant="ghost" disabled={busy} onClick={() => setEditing(true)}>Edit</Button>}{(own || user?.role === "admin") && <Button size="sm" variant="ghost" disabled={busy} onClick={remove}>Delete</Button>}{!own && <ReportDialog targetType="Answer" targetId={answer._id}/>}</div>
    </Card>;
}
