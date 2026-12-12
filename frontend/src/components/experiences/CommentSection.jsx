import { useState } from "react";
import { useComments, useCommentMutation } from "../../hooks/useComments";
import Card from "../ui/Card";
import Button from "../ui/Button";
import ErrorState from "../common/ErrorState";
import CommentForm from "./CommentForm";
import CommentCard from "./CommentCard";
export default function CommentSection({ experienceId }) {
    const [page, setPage] = useState(1);
    const query = useComments(experienceId, page);
    const mutation = useCommentMutation(experienceId);
    return <Card id="comments" className="feature-panel scroll-mt-24 space-y-4 p-4 sm:p-6"><h2 className="feature-section-heading">Discussion</h2><CommentForm loading={mutation.isPending} onSave={async content => { await mutation.mutateAsync({ content }); setPage(1); }} />{query.isPending ? <p>Loading comments...</p> : query.isError ? <ErrorState onRetry={query.refetch} /> : <>{query.data.comments.length === 0 && <p className="text-sm text-muted">No comments on this page.</p>}{query.data.comments.map(comment => <CommentCard key={comment._id} experienceId={experienceId} comment={comment} />)}<div className="flex flex-wrap items-center gap-2"><Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button><span className="text-sm">Page {page}</span><Button size="sm" variant="outline" disabled={!query.data.pagination.hasNextPage} onClick={() => setPage(page + 1)}>Next</Button></div></>}</Card>;
}
