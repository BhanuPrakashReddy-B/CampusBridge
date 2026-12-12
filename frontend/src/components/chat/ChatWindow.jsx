import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check, CheckCheck, Send, Trash2 } from "lucide-react";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import { useAuth } from "../../hooks/useAuth";
import { useChatSocket } from "../../hooks/useChatSocket";
import { useConversation, useMessages, useChatActions } from "../../hooks/useChat";

export default function ChatWindow({ id }) {
    const { user } = useAuth();
    const { connected, online, typing, emitTyping } = useChatSocket();
    const detail = useConversation(id);
    const history = useMessages(id);
    const { send, remove, read } = useChatActions(id);
    const [draft, setDraft] = useState("");
    const [visible, setVisible] = useState(() => document.visibilityState === "visible");
    const timer = useRef(null);
    const lastTyping = useRef(0);
    const scroll = useRef(null);
    const lastRead = useRef(null);
    const messages = [...new Map((history.data?.pages.slice().reverse().flatMap(p => p.messages) || []).map(m => [m._id, m])).values()];
    const latest = messages.at(-1)?._id;
    const unread = messages.some(m => m.sender?._id !== user?._id && !m.isRead && !m.isDeleted);
    const other = detail.data?.otherUser;
    const mark = read.mutate;

    useEffect(() => {
        const update = () => setVisible(document.visibilityState === "visible");
        document.addEventListener("visibilitychange", update);
        return () => document.removeEventListener("visibilitychange", update);
    }, []);
    useEffect(() => { if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight; }, [latest]);
    useEffect(() => {
        if (visible && latest && unread && lastRead.current !== latest) {
            lastRead.current = latest;
            mark(latest, { onError: () => { lastRead.current = null; } });
        }
    }, [latest, unread, visible, mark]);
    useEffect(() => () => { clearTimeout(timer.current); emitTyping(id, false); }, [id, emitTyping]);

    const changeDraft = value => {
        setDraft(value);
        clearTimeout(timer.current);
        if (!value.trim()) { emitTyping(id, false); lastTyping.current = 0; return; }
        if (Date.now() - lastTyping.current > 2000) { emitTyping(id, true); lastTyping.current = Date.now(); }
        timer.current = setTimeout(() => { emitTyping(id, false); lastTyping.current = 0; }, 2500);
    };
    const submit = async event => {
        event.preventDefault();
        if (!draft.trim() || send.isPending) return;
        try { await send.mutateAsync(draft.trim()); changeDraft(""); } catch { /* Keep draft for retry. */ }
    };
    const loadOlder = async () => {
        const element = scroll.current;
        const height = element?.scrollHeight || 0;
        const top = element?.scrollTop || 0;
        await history.fetchNextPage();
        requestAnimationFrame(() => { if (element) element.scrollTop = top + element.scrollHeight - height; });
    };
    if (detail.isPending) return <p className="p-4">Loading chat...</p>;
    if (detail.isError) return <div className="p-4 space-y-3"><Link to="/messages">Back to messages</Link><p>Unable to open conversation.</p><Button onClick={() => detail.refetch()}>Retry</Button></div>;
    return <section className="flex min-w-0 min-h-0 flex-col h-full">
        <header className="flex min-w-0 items-center gap-3 border-b border-border p-3 chat-header">
            <Link to="/messages" aria-label="Back to conversations" className="lg:hidden shrink-0"><ArrowLeft size={20}/></Link>
            <Avatar src={other?.avatar} name={other?.name} online={online.includes(other?._id)} className="shrink-0" />
            <div className="min-w-0 flex-1"><Link to={other?._id ? `/students/${other._id}` : "/messages"} className="block truncate font-bold">{other?.name || "Unavailable student"}</Link><p className={`text-xs ${connected && online.includes(other?._id) ? "text-success" : "text-muted"}`}>{!connected ? "Live connection unavailable" : online.includes(other?._id) ? "Online" : "Offline"}</p></div>
        </header>
        <div ref={scroll} className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3 chat-history" role="log" aria-label="Messages">
            {history.hasNextPage && <Button fullWidth size="sm" variant="ghost" loading={history.isFetchingNextPage} onClick={loadOlder}>Load older messages</Button>}
            {history.isPending && <p>Loading messages...</p>}
            {history.isError && <Button onClick={() => history.refetch()}>Retry messages</Button>}
            {!history.isPending && !history.isError && !messages.length && <p className="text-center text-muted text-sm">Start your conversation with a friendly hello.</p>}
            {messages.map(m => { const own = m.sender?._id === user?._id; return <div key={m._id} className={`flex ${own ? "justify-end" : "justify-start"}`}><div className={`min-w-0 max-w-[85%] rounded-2xl px-3 py-2 ${own ? "chat-own text-white" : "chat-other"}`}>
                <p className={`whitespace-pre-wrap wrap-break-word text-sm ${m.isDeleted ? "italic opacity-70" : ""}`}>{m.content}</p>
                <div className="mt-1 flex flex-wrap items-center justify-end gap-2 text-[11px] opacity-80"><span>{new Date(m.createdAt).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</span>{own && !m.isDeleted && <>{m.isRead ? <CheckCheck size={15} aria-label="Read"/> : <Check size={15} aria-label="Sent"/>}<button aria-label="Delete message" disabled={remove.isPending} onClick={() => { if (window.confirm("Delete this message for both students?")) remove.mutate(m._id); }}><Trash2 size={14}/></button></>}</div>
            </div></div>; })}
        </div>
        <p className="min-h-5 px-3 text-xs text-muted" aria-live="polite">{typing[id]?.length ? `${other?.name || "Student"} is typing...` : ""}</p>
        <form onSubmit={submit} className="flex min-w-0 items-end gap-2 border-t border-border p-3 chat-header">
            <textarea aria-label="Message" rows={2} maxLength={3000} value={draft} disabled={send.isPending || !other?.isActive} onChange={e => changeDraft(e.target.value)} placeholder="Write a message..." className="min-w-0 flex-1 resize-none rounded-xl border border-border bg-surface px-3 py-2 text-sm" />
            <Button type="submit" size="icon" className="chat-own" aria-label="Send message" loading={send.isPending} disabled={!draft.trim() || !other?.isActive} leftIcon={Send}/>
        </form>
    </section>;
}
