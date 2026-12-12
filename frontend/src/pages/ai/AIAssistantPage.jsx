import { useState, useRef, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus, Send, Sparkles, Pencil, Trash2, GraduationCap, CodeXml, BriefcaseBusiness, History, PanelLeftClose, PanelLeftOpen, ArrowUpRight, Search, LoaderCircle, ShieldCheck } from 'lucide-react';
import Button from '../../components/ui/Button';
import AIMessage from '../../components/chatbot/AIMessage';
import { getErrorMessage } from '../../utils/apiError';
import { getChatbotStatus, getAIConversations, createAIConversation, renameAIConversation, deleteAIConversation, getAIMessages, sendAIMessage } from '../../services/chatbot.service';

const prompts = [
    { title: 'Career coach', text: 'How should I prepare for placements?', icon: BriefcaseBusiness, color: 'ai-prompt-career' },
    { title: 'Campus guide', text: 'What are the university attendance rules?', icon: GraduationCap, color: 'ai-prompt-campus' },
    { title: 'Technical mentor', text: 'Explain retrieval augmented generation.', icon: CodeXml, color: 'ai-prompt-code' }
];
const base = '/ai-assistant';

function ChatPanel({ id, busy, send, status, historyOpen, toggleHistory, newChat }) {
    const [question, setQuestion] = useState('');
    const scrollArea = useRef(null);
    const composer = useRef(null);
    const history = useInfiniteQuery({
        queryKey: ['ai-messages', id],
        queryFn: ({ pageParam }) => getAIMessages(id, pageParam),
        initialPageParam: undefined,
        getNextPageParam: (last) => last.pagination.hasMore ? last.pagination.nextCursor : undefined,
        enabled: !!id
    });
    const pages = history.data?.pages;
    const messages = pages ? [...pages].reverse().flatMap(page => page.messages) : [];
    const lastId = messages.at(-1)?._id;
    useEffect(() => {
        const area = scrollArea.current;
        if (area) area.scrollTop = area.scrollHeight;
    }, [lastId, busy]);
    const submit = async (event) => {
        event.preventDefault();
        const text = question.trim();
        if (!text || busy || text.length > 2000) return;
        if (await send(text, id)) setQuestion('');
    };
    return <section className="flex min-w-0 min-h-0 flex-1 flex-col ai-chat-panel overflow-hidden">
        <header className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-2 sm:px-4">
            <button type="button" className="ai-history-toggle" title={historyOpen ? "Hide history" : "Show history"} aria-label={historyOpen ? "Hide conversation history" : "Show conversation history"} aria-expanded={historyOpen} aria-controls="ai-history-sidebar" onClick={toggleHistory}>{historyOpen ? <PanelLeftClose size={22}/> : <PanelLeftOpen size={22}/>}<span className="hidden sm:inline">History</span></button>
            <span className="ai-orb ai-orb-small"><Sparkles size={22}/></span><div className="min-w-0"><h2 className="font-semibold truncate">{pages?.[0]?.conversation?.title || 'CampusBridge AI'}</h2><p className="text-xs text-muted">{status.isError ? 'AI service unavailable' : status.isSuccess ? 'AI service reachable' : 'Checking service…'}</p></div><button type="button" disabled={busy} onClick={newChat} className="ai-history-action ml-auto" title="New conversation" aria-label="New conversation"><Plus size={22}/></button>
        </header>
        <div ref={scrollArea} className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 py-3 sm:px-6 ai-chat-history" aria-live="polite"><div className="ai-reading-column space-y-4">
            {history.isPending && id && <p>Loading messages…</p>}
            {history.isError && <div><p>{getErrorMessage(history.error)}</p><Button onClick={() => history.refetch()}>Retry</Button></div>}
            {history.hasNextPage && <Button variant="outline" disabled={history.isFetchingNextPage} onClick={() => history.fetchNextPage()}>Load older messages</Button>}
            {!messages.length && !busy && (!id || history.isSuccess) && <div className="mx-auto max-w-4xl py-8 sm:py-14 text-center space-y-5">
                <div className="ai-orb mx-auto"><Sparkles size={38}/></div>
                <p className="text-xs font-bold uppercase tracking-[.25em] text-cyan-300">Your campus intelligence</p>
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">What would you like to explore?</h2>
                <p className="text-secondary">Get help with campus information, career preparation and technical concepts.</p>
                <div className="grid gap-3 sm:grid-cols-3 text-left">{prompts.map(({ title, text, icon: Icon, color }) => <button key={title} type="button" onClick={() => { setQuestion(text); composer.current?.focus(); }} className={`ai-prompt ${color}`}><Icon size={24}/><span className="font-bold">{title}</span><span className="text-sm text-secondary">{text}</span><ArrowUpRight size={17} className="self-end"/></button>)}</div>
                <p className="text-xs text-muted flex justify-center items-center gap-2"><ShieldCheck size={15}/> Campus answers may include source citations.</p>
            </div>}
            {messages.map(message => <AIMessage key={message._id} message={message}/>)}
            {busy && <div className="ai-thinking flex items-center gap-3" role="status"><LoaderCircle className="animate-spin text-cyan-300" size={22}/><div><p className="font-semibold">Preparing your response</p><p className="text-xs text-muted">Retrieving context and generating an answer…</p></div></div>}
            </div>
        </div>
        <form onSubmit={submit} className="ai-composer shrink-0 px-3 py-2 sm:px-5">
            <div className="ai-reading-column">
                <div className="ai-composer-row">
                    <textarea ref={composer} aria-label="Your question" value={question} onChange={event => setQuestion(event.target.value)} maxLength={2000} rows={1} placeholder="Ask CampusBridge AI…" className="ai-compact-input" disabled={busy}/>
                    <Button type="submit" size="sm" disabled={!question.trim() || busy || status.isError} loading={busy} rightIcon={Send} className="ai-send shrink-0">Send</Button>
                </div>
                <div className="ai-composer-meta"><span>{question.length}/2000</span><span>AI can make mistakes. Verify important information with official sources.</span></div>
            </div>
        </form>
    </section>;
}

export default function AIAssistantPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const client = useQueryClient();
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [historyOpen, setHistoryOpen] = useState(false);
    const newChat = () => { navigate(base); setHistoryOpen(false); };
    const lock = useRef(false);
    const [busy, setBusy] = useState(false);
    const status = useQuery({ queryKey: ['ai-status'], queryFn: getChatbotStatus, retry: false, refetchInterval: 60000 });
    const conversations = useQuery({ queryKey: ['ai-conversations', page], queryFn: () => getAIConversations(page) });
    const refresh = () => client.invalidateQueries({ queryKey: ['ai-conversations'] });
    const rename = useMutation({ mutationFn: ({ id, title }) => renameAIConversation(id, title), onSuccess: (_, variables) => { refresh(); client.invalidateQueries({ queryKey: ['ai-messages', variables.id] }); }, onError: error => toast.error(getErrorMessage(error)) });
    const remove = useMutation({ mutationFn: deleteAIConversation, onSuccess: (_, deletedId) => { if (id === deletedId) navigate(base); refresh(); }, onError: error => toast.error(getErrorMessage(error)) });
    const send = async (question, conversationId) => {
        if (lock.current) return false;
        lock.current = true;
        setBusy(true);
        let target = conversationId;
        try {
            if (!target) {
                const result = await createAIConversation();
                target = result.conversation._id;
            }
            await sendAIMessage(target, question);
            await client.invalidateQueries({ queryKey: ['ai-messages', target] });
            refresh();
            if (!conversationId) navigate(`${base}/${target}`);
            return true;
        } catch (error) {
            toast.error(getErrorMessage(error));
            if (target) client.invalidateQueries({ queryKey: ['ai-messages', target] });
            refresh();
            return false;
        } finally {
            lock.current = false;
            setBusy(false);
        }
    };
    return <div className="feature-page feature-ai ai-workspace relative flex overflow-hidden">
        {historyOpen && <button type="button" className="absolute inset-0 z-10 bg-black/60 lg:hidden" aria-label="Close history" onClick={() => setHistoryOpen(false)}/>}
        <aside id="ai-history-sidebar" hidden={!historyOpen} className={`ai-history-panel ${historyOpen ? "flex" : "hidden"} absolute inset-y-0 left-0 z-20 w-[min(85%,260px)] lg:relative lg:z-auto shrink-0 flex-col border-r border-border p-3 gap-2 min-h-0 overflow-y-auto`}>
            <div className="flex items-center gap-3"><span className="ai-orb ai-orb-small"><Sparkles size={22}/></span><div><h1 className="font-bold text-lg">AI Assistant</h1><p className="text-xs text-cyan-200">CampusBridge Intelligence</p></div><button type="button" className="ai-history-action ml-auto" aria-label="Close history" onClick={() => setHistoryOpen(false)}><PanelLeftClose size={20}/></button></div>
            <Button disabled={busy} leftIcon={Plus} className="ai-send" onClick={newChat}>New conversation</Button>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-sky-200"><History size={15}/> Conversation history</div>
            <label className="flex items-center gap-2 ai-input rounded-xl p-2"><Search size={17}/><input aria-label="Filter chats on this page" placeholder="Filter this page…" value={search} onChange={event => setSearch(event.target.value)} className="min-w-0 w-full bg-transparent text-sm outline-none"/></label>
            {conversations.isPending && <p>Loading chats…</p>}
            {conversations.isError && <Button onClick={() => conversations.refetch()}>Retry history</Button>}
            <div className="flex-1 min-h-0 overflow-y-auto space-y-2">
                {conversations.data?.conversations.filter(chat => chat.title.toLowerCase().includes(search.toLowerCase())).map(chat => <div key={chat._id} className={`rounded-xl p-2 flex items-center gap-2 border border-transparent ${chat._id === id ? 'ai-active-chat' : 'hover:bg-white/10'}`}>
                    <Link to={`${base}/${chat._id}`} className="min-w-0 flex-1 truncate text-sm" onClick={event => { if (busy) event.preventDefault(); else setHistoryOpen(false); }}>{chat.title}</Link>
                    <button disabled={busy || rename.isPending} className="ai-history-action" title="Rename chat" aria-label="Rename chat" onClick={() => { const title = window.prompt('Chat title', chat.title)?.trim(); if (title && title.length <= 100) rename.mutate({ id: chat._id, title }); }}><Pencil size={15}/></button>
                    <button disabled={busy || remove.isPending} className="ai-history-action text-rose-300" title="Delete chat" aria-label="Delete chat" onClick={() => { if (window.confirm('Delete this conversation?')) remove.mutate(chat._id); }}><Trash2 size={15}/></button>
                </div>)}
                {conversations.isSuccess && !conversations.data.conversations.length && <p className="text-sm text-muted">No chats on this page.</p>}
            </div>
            <div className="flex justify-between items-center gap-2"><Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</Button><span className="text-xs">{page}</span><Button size="sm" variant="outline" disabled={!conversations.data?.pagination.hasMore} onClick={() => setPage(p => p + 1)}>Next</Button></div>
        </aside>
        <ChatPanel key={id || 'new'} id={id} busy={busy} send={send} status={status} historyOpen={historyOpen} toggleHistory={() => setHistoryOpen(value => !value)} newChat={newChat}/>
    </div>;
}
