import Input from "../ui/Input";
import Textarea from "../ui/Textarea";
import Button from "../ui/Button";
export default function InterviewRoundForm({ index, register, errors, onRemove }) {
    const prefix = `rounds.${index}`;
    const error = errors?.rounds?.[index];
    return <div className="feature-subpanel min-w-0 space-y-3 rounded-xl border border-border p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Round {index + 1}</h3><Button size="sm" variant="outline" onClick={onRemove}>Remove</Button></div>
        <Input label="Round name" maxLength={100} error={error?.roundName?.message} {...register(`${prefix}.roundName`, { validate: v => Boolean(v.trim()) || "Enter round name" })} />
        <Input label="Duration" maxLength={100} {...register(`${prefix}.duration`)} />
        <Textarea label="Round description" maxLength={3000} error={error?.description?.message} {...register(`${prefix}.description`, { validate: v => Boolean(v.trim()) || "Enter round description" })} />
        <Textarea label="Questions (one per line)" error={error?.questions?.message} {...register(`${prefix}.questions`, { validate: v => { const lines = v.split(/\r?\n/).map(s => s.trim()).filter(Boolean); return (lines.length <= 30 && lines.every(s => s.length <= 1000)) || "Maximum 30 questions, 1000 characters each"; } })} />
    </div>;
}
