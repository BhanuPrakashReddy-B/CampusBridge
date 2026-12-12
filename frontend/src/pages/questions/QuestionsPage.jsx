import { MessagesSquare as BannerIcon, Plus as AddIcon, FolderOpen as FolderIcon } from "lucide-react";
import PageBanner from "../../components/common/PageBanner";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuestions, useDeleteQuestion } from "../../hooks/useQuestions";
import QuestionFilters from "../../components/questions/QuestionFilters";
import QuestionCard from "../../components/questions/QuestionCard";
import QuestionSkeleton from "../../components/questions/QuestionSkeleton";
import ErrorState from "../../components/common/ErrorState";
import Button from "../../components/ui/Button";
import { ROUTES } from "../../constants/route.constants";
import { getErrorMessage } from "../../utils/apiError";
export default function QuestionsPage({ mine = false }) {
    const [filters,setFilters] = useState({});
    const [page,setPage] = useState(1);
    const [confirmId,setConfirmId] = useState(null);
    const query = useQuestions(filters,page,mine);
    const deletion = useDeleteQuestion();
    const remove = async id => {
        try { await deletion.mutateAsync(id); setConfirmId(null); if (query.data?.questions.length === 1 && page > 1) setPage(p => p-1); } catch { /* Mutation displays error. */ }
    };
    return <section className="feature-page feature-community mx-auto max-w-5xl space-y-5">
        <PageBanner theme="community" icon={BannerIcon} title={mine ? "My Questions" : "Community Q&A"} description="Find answers, share knowledge and help your campus community."><Link className="feature-banner-link" to={mine ? ROUTES.QUESTIONS : ROUTES.MY_QUESTIONS}><FolderIcon size={17} />{mine ? "Explore" : "My Questions"}</Link><Link className="feature-banner-primary" to={ROUTES.CREATE_QUESTION}><AddIcon size={18} />Ask a question</Link></PageBanner>
        {!mine && <QuestionFilters onApply={values => { setFilters(values); setPage(1); }} />}
        {query.isPending ? <QuestionSkeleton /> : query.isError ? <ErrorState message={getErrorMessage(query.error)} onRetry={query.refetch} /> : <div className="space-y-4">
            {query.data.questions.length === 0 && <p className="rounded-xl border border-border p-6 text-center text-secondary">No questions found.</p>}
            {query.data.questions.map(item => <div key={item._id} className="min-w-0 space-y-2"><QuestionCard question={item} />{mine && <div className="feature-toolbar flex flex-wrap items-center justify-end gap-2">
                <Link className="rounded-xl border border-border px-3 py-2 text-sm" to={`/questions/${item._id}/edit`}>Edit</Link>
                {confirmId === item._id ? <><span className="text-sm">Delete permanently?</span><Button size="sm" variant="danger" loading={deletion.isPending} onClick={() => remove(item._id)}>Confirm</Button><Button size="sm" variant="outline" disabled={deletion.isPending} onClick={() => setConfirmId(null)}>Cancel</Button></> : <Button size="sm" variant="outline" disabled={deletion.isPending} onClick={() => setConfirmId(item._id)}>Delete</Button>}
            </div>}</div>)}
        </div>}
        <div className="feature-toolbar flex flex-wrap items-center justify-center gap-2"><Button variant="outline" size="sm" disabled={page === 1 || query.isFetching} onClick={() => setPage(p => p-1)}>Previous</Button><span className="text-sm">Page {page}</span><Button variant="outline" size="sm" disabled={!query.data?.pagination?.hasNextPage || query.isFetching || page >= 10000} onClick={() => setPage(p => p+1)}>Next</Button></div>
    </section>;
}
