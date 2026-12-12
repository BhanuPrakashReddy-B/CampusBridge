import { useState } from "react";
import Textarea from "../ui/Textarea";
import Button from "../ui/Button";
export default function CommentForm({ initial = "", label = "Comment", onSave, onCancel, loading }) {
    const [content, setContent] = useState(initial);
    const submit = async event => {
        event.preventDefault();
        if (!content.trim() || loading) return;
        try { await onSave(content.trim()); setContent(""); } catch { /* Mutation displays error. */ }
    };
    return <form onSubmit={submit} className="feature-subpanel min-w-0 space-y-2"><Textarea label={label} rows={3} value={content} maxLength={2000} onChange={event => setContent(event.target.value)} /><div className="flex flex-wrap justify-end gap-2">{onCancel && <Button variant="ghost" onClick={onCancel}>Cancel</Button>}<Button type="submit" loading={loading} disabled={!content.trim()}>{label === "Edit comment" ? "Save" : "Post"}</Button></div></form>;
}
