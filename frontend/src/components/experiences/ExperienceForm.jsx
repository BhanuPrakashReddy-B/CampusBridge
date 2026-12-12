import { useForm, useFieldArray } from "react-hook-form";
import { OPPORTUNITY_TYPES, INTERVIEW_TYPES, DIFFICULTY_CONFIG, RESULT_CONFIG } from "../../constants/experience.constants";
import Card from "../ui/Card";
import Input from "../ui/Input";
import Textarea from "../ui/Textarea";
import Button from "../ui/Button";
import ExperienceSelect from "./ExperienceSelect";
import InterviewRoundForm from "./InterviewRoundForm";
const splitTags = value => [...new Set(value.split(",").map(s => s.trim().toLowerCase()).filter(Boolean))];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
export default function ExperienceForm({ experience, onSave, saving, error }) {
    const { register, control, handleSubmit, formState: { errors } } = useForm({ defaultValues: {
        title: experience?.title ?? "", company: experience?.company ?? "", jobRole: experience?.jobRole ?? "",
        opportunityType: experience?.opportunityType ?? "internship", interviewType: experience?.interviewType ?? "on_campus",
        difficulty: experience?.difficulty ?? "medium", result: experience?.result ?? "pending", interviewDate: experience?.interviewDate?.slice(0,10) ?? today(),
        description: experience?.description ?? "", preparationTips: experience?.preparationTips ?? "", tags: experience?.tags?.join(", ") ?? "",
        rounds: (experience?.rounds ?? []).map(r => ({ roundName: r.roundName, description: r.description, duration: r.duration ?? "", questions: (r.questions ?? []).join("\n") }))
    } });
    const { fields, append, remove } = useFieldArray({ control, name: "rounds" });
    const lengthRule = (min,max) => ({ validate: v => (v.trim().length >= min && v.trim().length <= max) || `Enter ${min}–${max} characters` });
    const submit = values => onSave({ ...values, title: values.title.trim(), company: values.company.trim(), jobRole: values.jobRole.trim(), description: values.description.trim(), preparationTips: values.preparationTips.trim(), tags: splitTags(values.tags), rounds: values.rounds.map(r => ({ roundName: r.roundName.trim(), description: r.description.trim(), duration: r.duration.trim(), questions: r.questions.split(/\r?\n/).map(s => s.trim()).filter(Boolean) })) });
    return <form onSubmit={handleSubmit(submit)} className="min-w-0 space-y-5">
        <Card className="feature-panel space-y-4 p-4 sm:p-6"><h2 className="feature-section-heading">Basic information</h2>
            <Input label="Title" maxLength={200} error={errors.title?.message} {...register("title", lengthRule(5,200))} />
            <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Company" maxLength={100} error={errors.company?.message} {...register("company", lengthRule(1,100))} />
                <Input label="Job role" maxLength={100} error={errors.jobRole?.message} {...register("jobRole", lengthRule(1,100))} />
                {[["opportunityType","Opportunity",OPPORTUNITY_TYPES],["interviewType","Interview type",INTERVIEW_TYPES],["difficulty","Difficulty",DIFFICULTY_CONFIG],["result","Result",RESULT_CONFIG]].map(([name,label,options]) => <ExperienceSelect key={name} label={label} options={options} {...register(name)} />)}
                <Input type="date" label="Interview date" max={today()} error={errors.interviewDate?.message} {...register("interviewDate", { required: "Select a date", validate: v => v <= today() || "Date cannot be in the future" })} />
            </div>
            <Textarea label="Overall experience" rows={6} maxLength={10000} error={errors.description?.message} {...register("description", lengthRule(20,10000))} />
        </Card>
        <Card className="feature-panel space-y-4 p-4 sm:p-6"><h2 className="feature-section-heading">Interview rounds</h2>
            {fields.map((field,index) => <InterviewRoundForm key={field.id} index={index} register={register} errors={errors} onRemove={() => remove(index)} />)}
            <Button variant="outline" disabled={fields.length >= 10} onClick={() => append({ roundName: "", description: "", duration: "", questions: "" })}>Add interview round</Button>
        </Card>
        <Card className="feature-panel space-y-4 p-4 sm:p-6"><h2 className="feature-section-heading">Preparation and skills</h2>
            <Textarea label="Preparation tips" maxLength={5000} {...register("preparationTips")} />
            <Input label="Technical tags (comma separated)" placeholder="DSA, Java, SQL" error={errors.tags?.message} {...register("tags", { validate: v => { const tags = splitTags(v); return (tags.length <= 15 && tags.every(t => t.length <= 50)) || "Maximum 15 tags, 50 characters each"; } })} />
        </Card>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex justify-end"><Button type="submit" loading={saving}>{experience ? "Save changes" : "Publish experience"}</Button></div>
    </form>;
}
