import { useState, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import Button from "../ui/Button";
import Textarea from "../ui/Textarea";
import { createReport } from "../../services/report.service";
import { getErrorMessage } from "../../utils/apiError";
const reasons = ["spam", "harassment", "inappropriate_content", "false_information", "privacy_violation", "impersonation", "other"];
export default function ReportDialog({ targetType, targetId }) {
    const dialog = useRef(null);
    const [reason, setReason] = useState("spam");
    const [description, setDescription] = useState("");
    const mutation = useMutation({ mutationFn: createReport, onSuccess: () => { toast.success("Report submitted"); dialog.current?.close(); setDescription(""); setReason("spam"); }, onError: error => toast.error(getErrorMessage(error)) });
    return <>
        <Button size="sm" variant="ghost" onClick={() => dialog.current.showModal()}>Report</Button>
        <dialog ref={dialog} className="m-auto w-[calc(100%-24px)] max-w-md rounded-xl border border-border bg-surface p-5 text-foreground backdrop:bg-black/50" onCancel={event => { if (mutation.isPending) event.preventDefault(); }}>
            <form className="space-y-4" onSubmit={event => { event.preventDefault(); if (!mutation.isPending) mutation.mutate({ targetType, targetId, reason, description: description.trim() }); }}>
                <h2 className="text-lg font-bold">Report content</h2>
                <label className="block text-sm">Reason<select className="mt-2 w-full rounded-xl border border-border bg-surface p-3" value={reason} onChange={event => setReason(event.target.value)}>{reasons.map(value => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</select></label>
                <Textarea label="Additional details" value={description} maxLength={2000} onChange={event => setDescription(event.target.value)} />
                <div className="flex flex-wrap justify-end gap-2"><Button variant="outline" disabled={mutation.isPending} onClick={() => dialog.current.close()}>Cancel</Button><Button type="submit" loading={mutation.isPending} disabled={reason === "other" && description.trim().length < 10}>Submit report</Button></div>
            </form>
        </dialog>
    </>;
}
