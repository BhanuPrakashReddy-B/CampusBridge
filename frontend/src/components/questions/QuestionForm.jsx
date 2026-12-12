import { useForm } from "react-hook-form";
import { QUESTION_CATEGORIES } from "../../constants/question.constants";
import Card from "../ui/Card";
import Input from "../ui/Input";
import Textarea from "../ui/Textarea";
import Button from "../ui/Button";
import ExperienceSelect from "../experiences/ExperienceSelect";

const splitTags = value => [...new Set(value.split(",").map(tag => tag.trim().toLowerCase()).filter(Boolean))];
const lengthRule = (min, max) => ({ validate: value => (value.trim().length >= min && value.trim().length <= max) || `Enter ${min}–${max} characters` });

export default function QuestionForm({ question, onSave, saving, error }) {
    const { register, handleSubmit, formState: { errors } } = useForm({ defaultValues: {
        title: question?.title ?? "", description: question?.description ?? "",
        category: question?.category ?? "", tags: question?.tags?.join(", ") ?? ""
    } });
    const submit = values => onSave({ title: values.title.trim(), description: values.description.trim(), category: values.category, tags: splitTags(values.tags) });
    return <form className="space-y-4" onSubmit={handleSubmit(submit)}>
        <Card className="feature-panel space-y-5 p-4 sm:p-6">
            <Input label="Question title" placeholder="What would you like to know?" maxLength={200} error={errors.title?.message} {...register("title", lengthRule(10, 200))} />
            <ExperienceSelect label="Category" options={{ "": "Select category", ...QUESTION_CATEGORIES }} error={errors.category?.message} {...register("category", { required: "Select a category" })} />
            <Textarea label="Description" rows={8} maxLength={10000} placeholder="Explain your question and what you have tried." error={errors.description?.message} {...register("description", lengthRule(20, 10000))} />
            <Input label="Tags (comma separated)" placeholder="DSA, Java, placements" error={errors.tags?.message} {...register("tags", { validate: value => { const tags = splitTags(value); return (tags.length <= 10 && tags.every(tag => tag.length <= 30)) || "Maximum 10 tags, 30 characters each"; } })} />
        </Card>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex justify-end"><Button type="submit" loading={saving}>{question ? "Save changes" : "Publish question"}</Button></div>
    </form>;
}
