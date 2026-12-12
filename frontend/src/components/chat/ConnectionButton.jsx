import { useNavigate } from "react-router-dom";
import { UserPlus, MessageCircle } from "lucide-react";
import Button from "../ui/Button";
import { useConnectionStatus } from "../../hooks/useMessageRequests";

export default function ConnectionButton({ student }) {
    const navigate = useNavigate();
    const id = student._id;
    const { data, isPending, isError, refetch } = useConnectionStatus(id);
    if (isPending) return <Button disabled loading>Checking</Button>;
    if (isError) return <Button variant="outline" onClick={() => refetch()}>Retry connection</Button>;
    if (data.canMessage && data.conversationId) return <Button leftIcon={MessageCircle} onClick={() => navigate(`/messages/${data.conversationId}`)}>Message</Button>;
    if (data.status === "pending") return <Button variant="outline" onClick={() => navigate(`/message-requests?direction=${data.direction}`)}>{data.direction === "incoming" ? "Review request" : "Request pending"}</Button>;
    if (!data.canSendRequest) return <Button disabled variant="outline">{data.status === "rejected" ? "Request rejected" : "Connection unavailable"}</Button>;
    return <Button leftIcon={UserPlus} onClick={() => navigate(`/message-requests?userId=${encodeURIComponent(id)}`)}>Connect</Button>;
}
