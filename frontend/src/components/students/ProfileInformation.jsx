import {
    BriefcaseBusiness,
    GraduationCap,
    CodeXml,
    Building2
} from "lucide-react";

import {
    PLACEMENT_STATUS
} from "../../constants/student.constants";

import Card from "../ui/Card";
import Badge from "../ui/Badge";

export default function ProfileInformation({ student }) {
    const placement =
        PLACEMENT_STATUS[student.placementStatus];

    return (
        <div className="grid gap-5 lg:grid-cols-2">

            {/* PROFESSIONAL INFORMATION */}

            <Card className="feature-panel p-5 sm:p-6">
                <div className="mb-5 flex items-center gap-3">
                    <div className="gradient-career rounded-xl p-3 text-white">
                        <BriefcaseBusiness size={22} />
                    </div>

                    <h2 className="text-lg font-bold">
                        Professional Experience
                    </h2>
                </div>

                {student.company || student.jobRole ? (
                    <div className="flex items-start gap-4 rounded-xl bg-surface-secondary p-4">
                        <div className="rounded-xl bg-primary-soft p-3 text-primary-text">
                            <Building2 size={24} />
                        </div>

                        <div className="min-w-0">
                            <h3 className="wrap-break-word font-semibold">
                                {student.jobRole || "Company"}
                            </h3>

                            {student.company && (
                                <p className="mt-1 text-sm text-secondary">
                                    {student.company}
                                </p>
                            )}

                            {placement && (
                                <div className="mt-3">
                                    <Badge variant={placement.variant}>
                                        {placement.label}
                                    </Badge>
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <p className="text-sm text-muted">
                        No professional experience added yet.
                    </p>
                )}
            </Card>

            {/* EDUCATION */}

            <Card className="feature-panel p-5 sm:p-6">
                <div className="mb-5 flex items-center gap-3">
                    <div className="gradient-community rounded-xl p-3 text-white">
                        <GraduationCap size={22} />
                    </div>

                    <h2 className="text-lg font-bold">
                        Education
                    </h2>
                </div>

                <div className="space-y-4">
                    <div>
                        <p className="text-xs text-muted">
                            Department
                        </p>

                        <p className="mt-1 font-semibold">
                            {student.department || "Not specified"}
                        </p>
                    </div>

                    <div>
                        <p className="text-xs text-muted">
                            Graduation Year
                        </p>

                        <p className="mt-1 font-semibold">
                            {student.graduationYear || "Not specified"}
                        </p>
                    </div>
                </div>
            </Card>

            {/* TECHNICAL SKILLS */}

            <Card className="feature-panel p-5 sm:p-6 lg:col-span-2">
                <div className="mb-5 flex items-center gap-3">
                    <div className="gradient-ai rounded-xl p-3 text-white">
                        <CodeXml size={22} />
                    </div>

                    <h2 className="text-lg font-bold">
                        Technical Skills
                    </h2>
                </div>

                {student.skills?.length > 0 ? (
                    <div className="flex flex-wrap gap-3">
                        {student.skills.map((skill) => (
                            <span
                                key={skill}
                                className="rounded-xl border border-primary/20 bg-primary-soft px-4 py-2 text-sm font-medium text-primary-text"
                            >
                                {skill}
                            </span>
                        ))}
                    </div>
                ) : (
                    <p className="text-sm text-muted">
                        No technical skills added yet.
                    </p>
                )}
            </Card>
        </div>
    );
}