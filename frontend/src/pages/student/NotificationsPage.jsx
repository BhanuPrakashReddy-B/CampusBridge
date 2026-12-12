import PageBanner from "../../components/common/PageBanner";
import { Trash2, Inbox, Mail, MailOpen } from "lucide-react";
import { useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { useNotifications, useNotificationActions } from "../../hooks/useNotifications";
import NotificationCard from "../../components/notifications/NotificationCard";
import Button from "../../components/ui/Button";
import Spinner from "../../components/ui/Spinner";
import ErrorState from "../../components/common/ErrorState";
import EmptyState from "../../components/common/EmptyState";

export default function NotificationsPage() {
    const [status, setStatus] = useState("all");
    const [page, setPage] = useState(1);
    const query = useNotifications(status, page);
    const actions = useNotificationActions();
    const data = query.data;
    return (
        <section className="feature-page feature-notifications mx-auto max-w-3xl space-y-5">
            <PageBanner title="Notifications" description="Stay updated with your community." theme="notifications" icon={Bell}>
                <Button size="sm" variant="outline" leftIcon={CheckCheck} loading={actions.readAll.isPending} disabled={!data?.unreadCount} onClick={() => actions.readAll.mutate()}>Mark all as read</Button>
            </PageBanner>
            <div className="feature-toolbar flex flex-wrap gap-2">
                {["all", "unread", "read"].map(value => <Button key={value} size="sm" variant={status === value ? "primary" : "outline"} leftIcon={value === "all" ? Inbox : value === "unread" ? Mail : MailOpen} aria-pressed={status === value} onClick={() => { setStatus(value); setPage(1); }}>{value[0].toUpperCase() + value.slice(1)}</Button>)}
                <Button size="sm" variant="ghost" leftIcon={Trash2} loading={actions.clear.isPending} onClick={() => { if (window.confirm("Clear all read notifications?")) actions.clear.mutate(); }}>Clear read</Button>
            </div>
            {query.isPending ? <div className="flex justify-center py-12"><Spinner /></div> : query.isError ? <ErrorState onRetry={query.refetch} /> : <>
                {data.notifications.length === 0 ? <EmptyState icon={Bell} title="No notifications" description="New activity will appear here." /> : <div className="space-y-3">{data.notifications.map(notification => <NotificationCard key={notification._id} notification={notification} actions={actions} />)}</div>}
                <div className="flex items-center justify-between gap-2"><Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(old => old - 1)}>Previous</Button><span className="text-sm text-secondary">Page {page}</span><Button variant="outline" size="sm" disabled={!data.pagination.hasNextPage} onClick={() => setPage(old => old + 1)}>Next</Button></div>
            </>}
        </section>
    );
}
