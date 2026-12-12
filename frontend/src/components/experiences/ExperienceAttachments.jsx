import { useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import Card from "../ui/Card";
import Button from "../ui/Button";
import { uploadAttachments, deleteAttachment } from "../../services/experience.service";
import { getErrorMessage } from "../../utils/apiError";
export default function ExperienceAttachments({ experience, own }) {
    const input = useRef(null);
    const client = useQueryClient();
    const attachments = experience.attachments ?? [];
    const mutation = useMutation({ mutationFn: ({ files, attachmentId }) => files ? uploadAttachments(experience._id, files) : deleteAttachment(experience._id, attachmentId), onSuccess: async () => { await client.invalidateQueries({ queryKey: ["experiences"] }); toast.success("Attachments updated"); }, onError: error => toast.error(getErrorMessage(error)) });
    const select = event => {
        const files = Array.from(event.target.files); event.target.value = "";
        if (!files.length) return;
        if (files.length + attachments.length > 5 || files.some(file => !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024)) return toast.error("Maximum 5 images total, JPEG/PNG/WebP, 5 MB each");
        mutation.mutate({ files });
    };
    if (!own && !attachments.length) return null;
    return <Card className="feature-panel space-y-4 p-4 sm:p-6"><h2 className="feature-section-heading">Attachments</h2><div className="grid gap-3 sm:grid-cols-2">{attachments.map(item => <div key={item._id} className="min-w-0 space-y-2"><a href={item.url} target="_blank" rel="noopener noreferrer"><img className="max-h-64 w-full rounded-xl object-contain" src={item.url} alt={item.originalName || "Interview attachment"} loading="lazy" /></a>{own && <Button size="sm" variant="outline" disabled={mutation.isPending} onClick={() => { if (window.confirm("Remove this image?")) mutation.mutate({ attachmentId: item._id }); }}>Remove</Button>}</div>)}</div>{own && <><input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" onChange={select} /><Button loading={mutation.isPending} disabled={attachments.length >= 5} onClick={() => input.current.click()}>Upload images</Button><p className="text-xs text-muted">{attachments.length}/5 images · Maximum 5 MB each</p></>}</Card>;
}
