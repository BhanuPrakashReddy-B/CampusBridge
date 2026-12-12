import { Check, X, MessageCircle, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import Avatar from "../ui/Avatar";
import Badge from "../ui/Badge";
import Card from "../ui/Card";
import Button from "../ui/Button";
import { useConnectionStatus, useRespondToRequest } from "../../hooks/useMessageRequests";

export default function MessageRequestCard({ request, direction }) {
    const student = direction === "incoming" ? request.sender : request.receiver;
    const mutation = useRespondToRequest();
    const connection = useConnectionStatus(request.status === "accepted" ? student?._id : undefined);
    const act = action => {
        if (action !== "accept" && !window.confirm(`Do you want to ${action} this request?`)) return;
        mutation.mutate({ id: request._id, action });
    };
    return <Card className="feature-content-card space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start gap-3">
            <Avatar name={student?.name} src={student?.avatar} />
            <div className="min-w-0 flex-1">
                {student?._id ? <Link to={`/students/${student._id}`} className="break-words font-bold hover:text-primary-text">{student.name}</Link> : <p>Unavailable student</p>}
                <p className="break-words text-sm text-muted">{student?.department} {student?.graduationYear}</p>
            </div>
            <Badge variant={request.status === "accepted" ? "success" : request.status === "pending" ? "warning" : "default"}>{request.status}</Badge>
        </div>
        <p className="whitespace-pre-wrap break-words rounded-xl bg-surface-secondary p-3 text-sm">{request.message}</p>
        <p className="flex items-center gap-2 text-xs text-muted"><Clock size={14}/>{new Date(request.createdAt).toLocaleDateString()}</p>
        {request.status === "pending" && <div className="flex flex-wrap gap-2">
            {direction === "incoming" ? <>
                <Button variant="success" leftIcon={Check} disabled={mutation.isPending} onClick={() => act("accept")}>Accept</Button>
                <Button variant="outline" leftIcon={X} disabled={mutation.isPending} onClick={() => act("reject")}>Reject</Button>
            </> : <Button variant="outline" leftIcon={X} disabled={mutation.isPending} onClick={() => act("cancel")}>Cancel request</Button>}
        </div>}
        {request.status === "accepted" && connection.data?.canMessage && <Link className="feature-banner-link" to={`/messages/${connection.data.conversationId}`}><MessageCircle size={17}/> Open conversation</Link>}
    </Card>;
}
