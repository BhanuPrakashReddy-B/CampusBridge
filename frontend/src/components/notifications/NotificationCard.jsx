import { Link } from "react-router-dom";
import { Check, Trash2, Bell, ArrowUpRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";

function getDestination(notification) {
    const id = notification.referenceId;
    switch (notification.referenceType) {
        case "Experience": return `/experiences/${id}`;
        case "Question": return `/questions/${id}`;
        case "MessageRequest": return "/message-requests";
        case "Conversation": return `/messages/${id}`;
        default: return null;
    }
}

export default function NotificationCard({ notification, actions }) {
    const path = getDestination(notification);
    const busy = actions.read.isPending || actions.remove.isPending;
    const markRead = () => { if (!notification.isRead) actions.read.mutate(notification._id); };
    return (
        <article className={`flex flex-wrap items-start gap-3 rounded-2xl border border-border p-4 ${notification.isRead ? "bg-surface" : "notification-unread"}`}>
            <div className="relative"><Avatar name={notification.sender?.name || "CampusBridge"} src={notification.sender?.avatar} /><span className="notification-icon"><Bell size={12}/></span></div>
            <div className="min-w-0 flex-1">
                {path ? <Link to={path} onClick={markRead} className="break-words font-medium hover:underline">{notification.message} <ArrowUpRight size={14} className="inline text-primary-text"/></Link> : <p className="break-words font-medium">{notification.message}</p>}
                <p className="mt-1 text-xs text-secondary">{formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}{!notification.isRead && " · Unread"}</p>
            </div>
            <div className="ml-auto flex gap-1">
                {!notification.isRead && <Button variant="ghost" size="icon" aria-label="Mark as read" disabled={busy} onClick={markRead}><Check size={18} /></Button>}
                <Button variant="ghost" size="icon" aria-label="Delete notification" disabled={busy} onClick={() => actions.remove.mutate(notification._id)}><Trash2 size={18} /></Button>
            </div>
        </article>
    );
}
