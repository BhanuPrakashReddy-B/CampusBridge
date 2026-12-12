import { Send, X, UserPlus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useConnectionStatus, useSendRequest } from "../../hooks/useMessageRequests";
import { useStudentProfile } from "../../hooks/useStudents";
import Card from "../ui/Card";
import Button from "../ui/Button";
import Textarea from "../ui/Textarea";
import ErrorState from "../common/ErrorState";
import { getErrorMessage } from "../../utils/apiError";

export default function SendRequestForm({ userId, onClose }) {
    const [message, setMessage] = useState("");
    const profile = useStudentProfile(userId);
    const status = useConnectionStatus(userId);
    const send = useSendRequest();
    const submit = event => {
        event.preventDefault();
        if (!status.data?.canSendRequest || message.trim().length < 5 || message.trim().length > 500) return;
        send.mutate({ receiverId: userId, message: message.trim() }, { onSuccess: onClose });
    };
    return <Card className="feature-panel space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="feature-section-heading"><UserPlus size={20}/>Send message request</h2>
            <Button variant="ghost" leftIcon={X} onClick={onClose}>Close</Button>
        </div>
        {profile.isPending || status.isPending ? <p>Loading student...</p> : profile.isError || status.isError ? <ErrorState message={getErrorMessage(profile.error || status.error)} onRetry={() => { profile.refetch(); status.refetch(); }} /> : <>
            <p>Connect with <Link className="font-semibold text-primary-text" to={`/students/${userId}`}>{profile.data.name}</Link></p>
            {status.data.canSendRequest ? <form onSubmit={submit} className="space-y-3">
                <Textarea label="Introduce yourself" value={message} onChange={event => setMessage(event.target.value)} required minLength={5} maxLength={500} placeholder="Hi! I would like to ask about internship preparation." />
                <p className="text-xs text-muted">{message.length}/500 characters</p>
                <Button type="submit" leftIcon={Send} loading={send.isPending} disabled={message.trim().length < 5}>Send request</Button>
            </form> : <p className="text-secondary">A new request cannot be sent to this student.</p>}
        </>}
    </Card>;
}
