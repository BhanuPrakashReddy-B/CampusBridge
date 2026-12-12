import { useState } from "react";
import { useForm } from "react-hook-form";

import {
    UserRound,
    GraduationCap,
    BriefcaseBusiness,
    CodeXml,
    Plus,
    X,
    Save,
    CodeXml as Github,
    BriefcaseBusiness as Linkedin
} from "lucide-react";

import { PLACEMENT_STATUS } from "../../constants/student.constants";
import { useUpdateProfile } from "../../hooks/useStudents";

import Card from "../ui/Card";
import Input from "../ui/Input";
import Textarea from "../ui/Textarea";
import Button from "../ui/Button";

const validateSocialLink = (value, domain) => {
    if (!value?.trim()) return true;

    try {
        const url = new URL(value);

        return (
            url.protocol === "https:" &&
            (
                url.hostname === domain ||
                url.hostname === `www.${domain}`
            )
        ) || `Enter a valid ${domain} HTTPS URL`;
    } catch {
        return "Enter a valid URL";
    }
};

export default function ProfileForm({ student }) {
    const updateMutation = useUpdateProfile();

    const [skills, setSkills] = useState(
        student.skills ?? []
    );

    const [skillInput, setSkillInput] = useState("");

    const {
        register,
        handleSubmit,
        formState: { errors }
    } = useForm({
        defaultValues: {
            name: student.name ?? "",
            department: student.department ?? "",
            graduationYear: student.graduationYear ?? "",
            bio: student.bio ?? "",
            placementStatus:
                student.placementStatus ?? "not_placed",
            company: student.company ?? "",
            jobRole: student.jobRole ?? "",
            github: student.github ?? "",
            linkedin: student.linkedin ?? ""
        }
    });

    // ---------------- ADD SKILL ----------------

    const handleAddSkill = () => {
        const skill = skillInput.trim();

        if (!skill || skill.length > 50) return;

        if (skills.length >= 20) return;

        const alreadyExists = skills.some(
            (item) =>
                item.toLowerCase() === skill.toLowerCase()
        );

        if (alreadyExists) return;

        setSkills((previous) => [...previous, skill]);
        setSkillInput("");
    };

    // ---------------- REMOVE SKILL ----------------

    const handleRemoveSkill = (skill) => {
        setSkills((previous) =>
            previous.filter((item) => item !== skill)
        );
    };

    // ---------------- UPDATE PROFILE ----------------

    const onSubmit = (values) => {
        const payload = {
            name: values.name.trim(),
            department: values.department.trim(),
            graduationYear: Number(values.graduationYear),
            bio: values.bio.trim(),
            placementStatus: values.placementStatus,
            company: values.company.trim(),
            jobRole: values.jobRole.trim(),
            github: values.github.trim(),
            linkedin: values.linkedin.trim(),
            skills
        };

        updateMutation.mutate(payload);
    };

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-5"
        >
            {/* PERSONAL INFORMATION */}

            <Card className="feature-panel space-y-5 p-5 sm:p-6">
                <div className="flex items-center gap-3">
                    <UserRound className="text-primary-text" />

                    <h2 className="text-lg font-bold">
                        Personal Information
                    </h2>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                        label="Full Name"
                        error={errors.name?.message}
                        {...register("name", {
                            required: "Name is required",
                            maxLength: {
                                value: 100,
                                message: "Name is too long"
                            }
                        })}
                    />

                    <Input
                        label="Username"
                        value={student.username ?? ""}
                        disabled
                    />
                </div>

                <Textarea
                    label="About You"
                    placeholder="Tell other students about yourself..."
                    rows={5}
                    error={errors.bio?.message}
                    {...register("bio", {
                        maxLength: {
                            value: 500,
                            message: "Bio cannot exceed 500 characters"
                        }
                    })}
                />
            </Card>

            {/* EDUCATION */}

            <Card className="feature-panel space-y-5 p-5 sm:p-6">
                <div className="flex items-center gap-3">
                    <GraduationCap className="text-primary-text" />

                    <h2 className="text-lg font-bold">
                        Academic Information
                    </h2>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                        label="Department"
                        error={errors.department?.message}
                        {...register("department", {
                            required: "Department is required"
                        })}
                    />

                    <Input
                        label="Graduation Year"
                        type="number"
                        error={errors.graduationYear?.message}
                        {...register("graduationYear", {
                            required: "Graduation year is required",
                            min: {
                                value: 2000,
                                message: "Invalid graduation year"
                            },
                            max: {
                                value: 2100,
                                message: "Invalid graduation year"
                            }
                        })}
                    />
                </div>
            </Card>

            {/* PROFESSIONAL INFORMATION */}

            <Card className="feature-panel space-y-5 p-5 sm:p-6">
                <div className="flex items-center gap-3">
                    <BriefcaseBusiness className="text-primary-text" />

                    <h2 className="text-lg font-bold">
                        Professional Information
                    </h2>
                </div>

                <div className="space-y-2">
                    <label
                        htmlFor="profile-placement-status"
                        className="text-sm font-medium"
                    >
                        Placement Status
                    </label>

                    <select
                        id="profile-placement-status"
                        className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm"
                        {...register("placementStatus")}
                    >
                        {Object.entries(PLACEMENT_STATUS).map(
                            ([value, item]) => (
                                <option key={value} value={value}>
                                    {item.label}
                                </option>
                            )
                        )}
                    </select>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                        label="Company"
                        placeholder="e.g. Microsoft"
                        {...register("company")}
                    />

                    <Input
                        label="Job Role"
                        placeholder="e.g. Software Engineer Intern"
                        {...register("jobRole")}
                    />
                </div>
            </Card>

            {/* TECHNICAL SKILLS */}

            <Card className="feature-panel space-y-5 p-5 sm:p-6">
                <div className="flex items-center gap-3">
                    <CodeXml className="text-primary-text" />

                    <h2 className="text-lg font-bold">
                        Technical Skills
                    </h2>
                </div>

                <div className="flex flex-wrap items-end gap-3">
                    <div className="min-w-0 flex-1 basis-36">
                        <Input
                            label="Add Skill"
                            placeholder="e.g. Machine Learning"
                            value={skillInput}
                            maxLength={50}
                            onChange={(event) =>
                                setSkillInput(event.target.value)
                            }
                            onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                    event.preventDefault();
                                    handleAddSkill();
                                }
                            }}
                        />
                    </div>

                    <Button
                        variant="secondary"
                        leftIcon={<Plus size={17} />}
                        disabled={
                            !skillInput.trim() ||
                            skills.length >= 20
                        }
                        onClick={handleAddSkill}
                    >
                        Add
                    </Button>
                </div>

                <div className="flex flex-wrap gap-2">
                    {skills.map((skill) => (
                        <div
                            key={skill}
                            className="flex items-center gap-2 rounded-lg bg-primary-soft px-3 py-2 text-sm text-primary-text"
                        >
                            {skill}

                            <button
                                type="button"
                                aria-label={`Remove ${skill}`}
                                onClick={() =>
                                    handleRemoveSkill(skill)
                                }
                                className="rounded p-0.5 hover:bg-surface-hover"
                            >
                                <X size={15} />
                            </button>
                        </div>
                    ))}
                </div>

                <p className="text-xs text-muted">
                    {skills.length}/20 skills added
                </p>
            </Card>

            {/* SOCIAL LINKS */}

            <Card className="feature-panel space-y-5 p-5 sm:p-6">
                <h2 className="text-lg font-bold">
                    Professional Links
                </h2>

                <Input
                    label="GitHub Profile"
                    icon={Github}
                    placeholder="https://github.com/username"
                    error={errors.github?.message}
                    {...register("github", {
                        validate: (value) =>
                            validateSocialLink(value, "github.com")
                    })}
                />

                <Input
                    label="LinkedIn Profile"
                    icon={Linkedin}
                    placeholder="https://www.linkedin.com/in/username"
                    error={errors.linkedin?.message}
                    {...register("linkedin", {
                        validate: (value) =>
                            validateSocialLink(value, "linkedin.com")
                    })}
                />
            </Card>

            <div className="flex justify-end">
                <Button
                    type="submit"
                    size="lg"
                    loading={updateMutation.isPending}
                    leftIcon={<Save size={18} />}
                >
                    Save Changes
                </Button>
            </div>
        </form>
    );
}