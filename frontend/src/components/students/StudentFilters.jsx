import { useForm } from "react-hook-form";
import { Search, SlidersHorizontal, RotateCcw } from "lucide-react";

import {
    DEFAULT_STUDENT_FILTERS,
    PLACEMENT_STATUS,
    STUDENT_RELATIONS
} from "../../constants/student.constants";

import Card from "../ui/Card";
import Input from "../ui/Input";
import Button from "../ui/Button";

const selectClassName =
    "w-full rounded-xl border border-border bg-surface px-3 py-3 text-sm text-foreground outline-none focus:border-primary";

export default function StudentFilters({ onApply }) {
    const { register, handleSubmit, reset } = useForm({
        defaultValues: DEFAULT_STUDENT_FILTERS
    });

    const handleReset = () => {
        reset(DEFAULT_STUDENT_FILTERS);
        onApply(DEFAULT_STUDENT_FILTERS);
    };

    return (
        <Card className="feature-panel p-4 sm:p-5">
            <form
                onSubmit={handleSubmit(onApply)}
                className="space-y-4"
            >
                <div className="flex items-center gap-2">
                    <SlidersHorizontal
                        size={19}
                        className="text-primary-text"
                    />

                    <h2 className="feature-section-heading">
                        Find Students
                    </h2>
                </div>

                <Input
                    placeholder="Search by name or username..."
                    icon={Search}
                    {...register("search")}
                />

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Input
                        label="Department"
                        placeholder="e.g. CSE"
                        {...register("department")}
                    />

                    <Input
                        label="Graduation Year"
                        type="number"
                        placeholder="e.g. 2027"
                        {...register("graduationYear")}
                    />

                    <div className="space-y-2">
                        <label
                            htmlFor="student-relation"
                            className="text-sm font-medium"
                        >
                            Student Relation
                        </label>

                        <select
                            id="student-relation"
                            className={selectClassName}
                            {...register("relation")}
                        >
                            {STUDENT_RELATIONS.map((item) => (
                                <option
                                    key={item.value}
                                    value={item.value}
                                >
                                    {item.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <Input
                        label="Company"
                        placeholder="e.g. Amazon"
                        {...register("company")}
                    />

                    <Input
                        label="Technical Skill"
                        placeholder="e.g. Python"
                        {...register("skill")}
                    />

                    <div className="space-y-2">
                        <label
                            htmlFor="placement-filter"
                            className="text-sm font-medium"
                        >
                            Placement Status
                        </label>

                        <select
                            id="placement-filter"
                            className={selectClassName}
                            {...register("placementStatus")}
                        >
                            <option value="">
                                All Statuses
                            </option>

                            {Object.entries(PLACEMENT_STATUS).map(
                                ([value, item]) => (
                                    <option
                                        key={value}
                                        value={value}
                                    >
                                        {item.label}
                                    </option>
                                )
                            )}
                        </select>
                    </div>
                </div>

                <div className="flex flex-wrap justify-end gap-3">
                    <Button
                        variant="outline"
                        leftIcon={<RotateCcw size={16} />}
                        onClick={handleReset}
                    >
                        Reset
                    </Button>

                    <Button
                        type="submit"
                        leftIcon={<Search size={17} />}
                    >
                        Search Students
                    </Button>
                </div>
            </form>
        </Card>
    );
}