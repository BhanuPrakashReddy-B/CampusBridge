import { useState } from "react";
import Button from "../ui/Button";
import Textarea from "../ui/Textarea";
export default function AnswerForm({ initialContent = "", onSave, saving, onCancel }) {
    const [content, setContent] = useState(initialContent);
    const [error, setError] = useState("");
    const submit = async event => {
        event.preventDefault();
        if (saving) return;
        const value = content.trim();
        if (value.length < 10 || value.length > 10000) { setError("Answer must contain 10 to 10,000 characters."); return; }
        setError("");
        try { await onSave(value); if (!onCancel) setContent(""); } catch { /* Keep draft for retry. Mutation displays error. */ }
    };
    return <form onSubmit={submit} className="feature-subpanel min-w-0 space-y-3">
        <Textarea label={onCancel ? "Edit answer" : "Your answer"} rows={5} value={content} maxLength={10000} disabled={saving} error={error} helperText={`${content.length}/10000 characters`} onChange={event => setContent(event.target.value)} required />
        <div className="flex flex-wrap gap-2"><Button type="submit" loading={saving}>{onCancel ? "Save answer" : "Post answer"}</Button>{onCancel && <Button variant="outline" disabled={saving} onClick={onCancel}>Cancel</Button>}</div>
    </form>;
}
