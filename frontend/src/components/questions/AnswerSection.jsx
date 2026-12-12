import { useState } from "react";
import { useAnswers, useCreateAnswer, useAcceptAnswer } from "../../hooks/useAnswers";
import AnswerCard from "./AnswerCard";
import AnswerForm from "./AnswerForm";
import Card from "../ui/Card";
import Button from "../ui/Button";
import Spinner from "../ui/Spinner";
import ErrorState from "../common/ErrorState";
import { getErrorMessage } from "../../utils/apiError";
export default function AnswerSection({ question, user, questionOwner }) {
    const [page, setPage] = useState(1);
    const [sort, setSort] = useState("top");
    const query = useAnswers(question._id, page, sort);
    const creation = useCreateAnswer();
    const acceptance = useAcceptAnswer();
    return <section id="answers" className="feature-subpanel min-w-0 space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">{query.data?.pagination?.totalAnswers ?? question.answersCount ?? 0} Answers</h2><select aria-label="Sort answers" className="max-w-full rounded-xl border border-border bg-surface p-2 text-sm" value={sort} onChange={event => {setSort(event.target.value);setPage(1);}}><option value="top">Top voted</option><option value="latest">Latest</option><option value="oldest">Oldest</option></select></header>
        {query.isPending ? <Spinner/> : query.isError ? <ErrorState message={getErrorMessage(query.error)} onRetry={query.refetch}/> : <div className="space-y-3">{query.data.answers.length === 0 && <p className="text-sm text-muted">{page === 1 ? "No answers yet. Share your knowledge!" : "No answers on this page."}</p>}{query.data.answers.map(answer => <AnswerCard key={answer._id} answer={answer} questionId={question._id} user={user} questionOwner={questionOwner} acceptance={acceptance} onDeleted={() => { if (page > 1 && query.data.answers.length === 1) setPage(p => p-1); }}/>)}</div>}
        <div className="flex flex-wrap items-center justify-center gap-2"><Button size="sm" variant="outline" disabled={page === 1 || query.isFetching} onClick={() => setPage(p => p-1)}>Previous</Button><span className="text-sm">Page {page}</span><Button size="sm" variant="outline" disabled={!query.data?.pagination?.hasNextPage || query.isFetching || page >= 10000} onClick={() => setPage(p => p+1)}>Next</Button></div>
        <Card className="p-4 sm:p-5"><AnswerForm saving={creation.isPending} onSave={async content => { await creation.mutateAsync({id:question._id,content});setSort("latest");setPage(1); }}/></Card>
    </section>;
}
