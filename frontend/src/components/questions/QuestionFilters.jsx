import { SlidersHorizontal, Search, RotateCcw } from "lucide-react";
import { useForm } from "react-hook-form";
import { QUESTION_CATEGORIES, QUESTION_FILTERS } from "../../constants/question.constants";
import Card from "../ui/Card";
import Input from "../ui/Input";
import Button from "../ui/Button";
import ExperienceSelect from "../experiences/ExperienceSelect";

export default function QuestionFilters({ onApply }) {
    const { register, handleSubmit, reset } = useForm({ defaultValues: QUESTION_FILTERS });
    return <Card className="feature-filter p-4 sm:p-5">
        <div className="feature-section-heading"><SlidersHorizontal size={21} /> Search and filters</div><form className="space-y-4" onSubmit={handleSubmit(values => onApply(Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]))))}>
            <Input label="Search questions" placeholder="Search titles, descriptions or tags" maxLength={100} {...register("search")} />
            <div className="grid gap-3 sm:grid-cols-2">
                <ExperienceSelect label="Category" options={{ "": "All categories", ...QUESTION_CATEGORIES }} {...register("category")} />
                <ExperienceSelect label="Status" options={{ "": "All questions", solved: "Solved", unsolved: "Unsolved", unanswered: "Unanswered" }} {...register("status")} />
                <Input label="Tag" maxLength={30} {...register("tag")} />
                <ExperienceSelect label="Sort by" options={{ latest: "Latest", oldest: "Oldest", popular: "Popular", top: "Top voted" }} {...register("sort")} />
            </div>
            <div className="flex flex-wrap justify-end gap-2">
                <Button leftIcon={RotateCcw} variant="outline" onClick={() => { reset(QUESTION_FILTERS); onApply(QUESTION_FILTERS); }}>Reset</Button>
                <Button leftIcon={Search} type="submit">Search</Button>
            </div>
        </form>
    </Card>;
}
