import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useComments, useCommentMutation } from "../../hooks/useComments";
import { formatExperienceDate } from "../../utils/experienceUtils";
import Button from "../ui/Button";
import Avatar from "../ui/Avatar";
import CommentForm from "./CommentForm";
import ReportDialog from "../common/ReportDialog";
import ErrorState from "../common/ErrorState";
export default function CommentCard({ experienceId, comment, reply = false }) {
    const { user, isAdmin } = useAuth();
    const [editing, setEditing] = useState(false);
    const [replying, setReplying] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [page, setPage] = useState(1);
    const mutation = useCommentMutation(experienceId);
    const replies = useComments(experienceId, page, comment._id, !reply && expanded);
    const own = Boolean(comment.author && String(comment.author._id) === String(user?._id ?? user?.id));
    return <article className="feature-subpanel min-w-0 space-y-3 border-b border-border py-4">
        <div className="flex min-w-0 items-center gap-3"><Avatar size="sm" name={comment.author?.name} src={comment.author?.avatar} /><div className="min-w-0 break-words">{comment.author ? <Link className="font-semibold" to={`/students/${comment.author._id}`}>{comment.author.name}</Link> : <span>Deleted comment</span>}<p className="text-xs text-muted">{formatExperienceDate(comment.createdAt)} {comment.isEdited && "· Edited"}</p></div></div>
        {editing ? <CommentForm initial={comment.content} label="Edit comment" loading={mutation.isPending} onCancel={() => setEditing(false)} onSave={async content => { await mutation.mutateAsync({ action: "edit", commentId: comment._id, content }); setEditing(false); }} /> : <p className="whitespace-pre-wrap break-words text-sm">{comment.content}</p>}
        {!comment.isDeleted && <div className="flex flex-wrap gap-1">{!reply && <Button size="sm" variant="ghost" onClick={() => setReplying(!replying)}>Reply</Button>}{own && <Button size="sm" variant="ghost" onClick={() => setEditing(!editing)}>Edit</Button>}{(own || isAdmin) && <Button size="sm" variant="ghost" disabled={mutation.isPending} onClick={() => { if (window.confirm("Delete this comment?")) mutation.mutate({ action: "delete", commentId: comment._id }); }}>Delete</Button>}{!own && <ReportDialog targetType="Comment" targetId={comment._id} />}</div>}
        {replying && !comment.isDeleted && <CommentForm label="Reply" loading={mutation.isPending} onCancel={() => setReplying(false)} onSave={async content => { await mutation.mutateAsync({ content, parentComment: comment._id }); setReplying(false); setPage(1); setExpanded(true); }} />}
        {!reply && (comment.repliesCount > 0 || expanded) && <><Button size="sm" variant="ghost" onClick={() => setExpanded(!expanded)}>{expanded ? "Hide replies" : `View replies (${comment.repliesCount})`}</Button>{expanded && <div className="min-w-0 border-l border-border pl-3">{replies.isPending ? <p>Loading replies...</p> : replies.isError ? <ErrorState onRetry={replies.refetch} /> : <>{replies.data.replies.map(item => <CommentCard key={item._id} experienceId={experienceId} comment={item} reply />)}<div className="flex flex-wrap gap-2">{page > 1 && <Button size="sm" variant="outline" onClick={() => setPage(page - 1)}>Previous</Button>}{replies.data.pagination.hasNextPage && <Button size="sm" variant="outline" onClick={() => setPage(page + 1)}>Next</Button>}</div></>}</div>}</>}
    </article>;
}
