import { MessageCircle, UserPlus, Search, Users } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import { useConversations } from "../../hooks/useChat";
import { useChatSocket } from "../../hooks/useChatSocket";

export default function ConversationList({ selected }) {
    const query = useConversations();
    const { online } = useChatSocket();
    const [search, setSearch] = useState("");
    const items = [...new Map((query.data?.pages.flatMap(p => p.conversations) || []).map(c => [c._id, c])).values()];
    const filtered = items.filter(c => `${c.otherUser?.name || ""} ${c.otherUser?.username || ""}`.toLowerCase().includes(search.toLowerCase().trim()));
    return <aside className="min-w-0 flex flex-col gap-3 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-bold text-xl"><MessageCircle size={21}/> Messages</h2><Link className="feature-banner-link" to="/message-requests"><UserPlus size={16}/> Requests</Link></div>
        <div className="relative"><Search size={17} className="absolute left-3 top-3 text-muted"/><input aria-label="Search loaded conversations" placeholder="Search conversations" value={search} onChange={e => setSearch(e.target.value)} className="w-full min-w-0 rounded-xl border border-border bg-surface pl-9 pr-3 py-2" /></div>
        <div className="min-h-0 overflow-y-auto space-y-1">
            {query.isPending && <p className="text-muted text-sm">Loading conversations...</p>}
            {query.isError && <Button onClick={() => query.refetch()}>Retry conversations</Button>}
            {!query.isPending && !query.isError && !filtered.length && <div className="space-y-3 rounded-xl bg-surface-secondary p-4"><p className="text-sm text-muted">No matching conversations. Connect with a student to start chatting.</p><Link to="/students" className="feature-banner-link"><Users size={16}/> Discover students</Link></div>}
            {filtered.map(c => <Link key={c._id} to={`/messages/${c._id}`} aria-current={selected === c._id ? "page" : undefined} className={`flex min-w-0 items-center gap-3 rounded-xl border border-transparent p-3 ${selected === c._id ? "chat-selected" : "hover:bg-surface-hover"}`}>
                <Avatar src={c.otherUser?.avatar} name={c.otherUser?.name} online={online.includes(c.otherUser?._id)} className="shrink-0" />
                <div className="min-w-0 flex-1"><p className="truncate font-semibold">{c.otherUser?.name || "Unavailable student"}</p><p className="truncate text-sm text-muted">{c.lastMessage?.content || "Start a conversation"}</p></div>
                {c.unreadCount > 0 && <span className="rounded-full bg-primary px-2 py-1 text-xs text-white">{c.unreadCount}</span>}
            </Link>)}
            {query.hasNextPage && <Button fullWidth variant="outline" loading={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>Load more conversations</Button>}
        </div>
    </aside>;
}
