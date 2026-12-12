import PageBanner from "../../components/common/PageBanner";
import { UserPlus, Users, Inbox, Send } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useMessageRequests, useRequestCounts } from "../../hooks/useMessageRequests";
import MessageRequestCard from "../../components/chat/MessageRequestCard";
import SendRequestForm from "../../components/chat/SendRequestForm";
import Button from "../../components/ui/Button";
import Spinner from "../../components/ui/Spinner";
import ErrorState from "../../components/common/ErrorState";
import EmptyState from "../../components/common/EmptyState";
import { getErrorMessage } from "../../utils/apiError";

export default function MessageRequestsPage() {
    const { user } = useAuth();
    const [params, setParams] = useSearchParams();
    const direction = params.get("direction") === "outgoing" ? "outgoing" : "incoming";
    const target = params.get("userId");
    const [status, setStatus] = useState("");
    const [page, setPage] = useState(1);
    const requests = useMessageRequests(direction, status, page);
    const counts = useRequestCounts();
    const changeDirection = value => { setPage(1); setParams({ direction: value }); };
    return <section className="feature-page feature-requests mx-auto max-w-4xl space-y-5">
        <PageBanner title="Message Requests" description="Manage your student connections." theme="requests" icon={UserPlus}>
            <Link to="/students" className="feature-banner-link"><Users size={18}/> Discover students</Link>
        </PageBanner>
        {target && /^[a-f0-9]{24}$/i.test(target) && target !== user?._id && <SendRequestForm key={target} userId={target} onClose={() => changeDirection("outgoing")} />}
        <div className="feature-toolbar flex flex-wrap gap-2">
            {['incoming', 'outgoing'].map(value => <Button key={value} variant={direction === value ? "primary" : "outline"} leftIcon={value === "incoming" ? Inbox : Send} aria-pressed={direction === value} onClick={() => changeDirection(value)}>{value === "incoming" ? "Incoming" : "Outgoing"} ({counts.data?.[`${value}Count`] ?? "—"})</Button>)}
        </div>
        <label className="block text-sm font-medium">Status
            <select className="mt-2 block w-full rounded-xl border border-border bg-surface p-3 sm:w-56" value={status} onChange={event => { setStatus(event.target.value); setPage(1); }}>
                <option value="">All statuses</option>
                {['pending', 'accepted', 'rejected', 'cancelled'].map(value => <option key={value} value={value}>{value}</option>)}
            </select>
        </label>
        {requests.isPending ? <div className="flex justify-center p-8"><Spinner /></div> : requests.isError ? <ErrorState message={getErrorMessage(requests.error)} onRetry={requests.refetch} /> : <>
            {requests.data.requests.length ? <div className="space-y-3">{requests.data.requests.map(request => <MessageRequestCard key={request._id} request={request} direction={direction} />)}</div> : <EmptyState icon={UserPlus} title="No requests" description="There are no message requests matching this filter." />}
            <div className="flex flex-wrap items-center justify-center gap-3">
                <Button variant="outline" disabled={page === 1} onClick={() => setPage(old => old - 1)}>Previous</Button>
                <span className="text-sm">Page {page}</span>
                <Button variant="outline" disabled={!requests.data.pagination.hasNextPage} onClick={() => setPage(old => old + 1)}>Next</Button>
            </div>
        </>}
    </section>;
}
