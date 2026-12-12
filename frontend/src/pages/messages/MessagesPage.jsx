import { Link } from "react-router-dom";
import { Users } from "lucide-react";
import { useParams } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import ConversationList from "../../components/chat/ConversationList";
import ChatWindow from "../../components/chat/ChatWindow";

export default function MessagesPage() {
    const { id } = useParams();
    return <div className="feature-page feature-messages chat-shell mx-auto grid min-w-0 h-[max(320px,calc(100dvh-190px))] md:h-[max(360px,calc(100dvh-125px))] overflow-hidden rounded-2xl border border-border bg-surface lg:grid-cols-[minmax(220px,30%)_minmax(0,1fr)]">
        <div className={`${id ? "hidden lg:block" : "block"} min-w-0 min-h-0 overflow-y-auto lg:border-r lg:border-border`}><ConversationList selected={id}/></div>
        <div className={`${id ? "block" : "hidden lg:block"} min-w-0 min-h-0`}>{id ? <ChatWindow key={id} id={id}/> : <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center text-muted"><div className="chat-empty-icon"><MessageCircle size={40}/></div><h1 className="text-xl font-bold text-foreground">Your conversations</h1><p>Select a conversation to start chatting.</p><Link to="/students" className="feature-banner-link"><Users size={18}/> Discover students</Link></div>}</div>
    </div>;
}
