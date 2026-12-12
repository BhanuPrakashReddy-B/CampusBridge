import { SlidersHorizontal, Search, RotateCcw } from "lucide-react";
import { useForm } from "react-hook-form";
import { OPPORTUNITY_TYPES, INTERVIEW_TYPES, DIFFICULTY_CONFIG, RESULT_CONFIG } from "../../constants/experience.constants";
import Input from "../ui/Input";
import Button from "../ui/Button";
import Card from "../ui/Card";
import ExperienceSelect from "./ExperienceSelect";
const defaults = { search: "", company: "", jobRole: "", tag: "", opportunityType: "", interviewType: "", difficulty: "", result: "", sort: "latest" };
export default function ExperienceFilters({ onApply }) {
    const { register, handleSubmit, reset } = useForm({ defaultValues: defaults });
    const apply = (values) => onApply(Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]).filter(([, value]) => value)));
    return <Card className="feature-filter p-4 sm:p-6"><div className="feature-section-heading"><SlidersHorizontal size={21} /> Search and filters</div><form onSubmit={handleSubmit(apply)} className="space-y-4">
        <Input label="Search experiences" maxLength={100} {...register("search")} />
        <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Input label="Company" maxLength={100} {...register("company")} />
            <Input label="Job role" maxLength={100} {...register("jobRole")} />
            <Input label="Technical tag" maxLength={50} {...register("tag")} />
            {[["opportunityType", "Opportunity", OPPORTUNITY_TYPES], ["interviewType", "Interview type", INTERVIEW_TYPES], ["difficulty", "Difficulty", DIFFICULTY_CONFIG], ["result", "Result", RESULT_CONFIG]].map(([name, label, options]) => <ExperienceSelect key={name} label={label} options={{ "": "All", ...options }} {...register(name)} />)}
            <ExperienceSelect label="Sort by" options={{ latest: "Latest", oldest: "Oldest", popular: "Popular" }} {...register("sort")} />
        </div>
        <div className="flex flex-wrap justify-end gap-2"><Button leftIcon={RotateCcw} variant="outline" onClick={() => { reset(defaults); onApply({}); }}>Reset</Button><Button leftIcon={Search} type="submit">Apply filters</Button></div>
    </form></Card>;
}
