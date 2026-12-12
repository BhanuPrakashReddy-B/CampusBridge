import { Link, generatePath } from "react-router-dom";

import {
    GraduationCap,
    BriefcaseBusiness,
    ArrowUpRight,
    BadgeCheck
} from "lucide-react";

import { useAuth } from "../../hooks/useAuth";
import { ROUTES } from "../../constants/route.constants";

import {
    PLACEMENT_STATUS,
    getStudentRelation
} from "../../constants/student.constants";

import Avatar from "../ui/Avatar";
import Badge from "../ui/Badge";
import Card from "../ui/Card";

export default function StudentCard({ student }) {
    const { user } = useAuth();

    const relation = getStudentRelation(student, user);

    const placement =
        PLACEMENT_STATUS[student.placementStatus];

    const profilePath = generatePath(
        ROUTES.STUDENT_PROFILE,
        { id: student._id }
    );

    return (
        <Card hoverable className="feature-content-card flex h-full min-w-0 w-full flex-col overflow-hidden">
            <div className="network-cover h-24" />

            <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
                <div className="-mt-14 mb-4 flex flex-wrap items-end justify-between gap-2">
                    <div className="rounded-full border-4 border-surface">
                        <Avatar
                            src={student.avatar}
                            name={student.name}
                            size="xl"
                        />
                    </div>

                    {relation && (
                        <Badge
                            variant={
                                relation === "Senior"
                                    ? "career"
                                    : "default"
                            }
                        >
                            {relation}
                        </Badge>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    <Link
                        to={profilePath}
                        className="min-w-0 truncate text-lg font-bold hover:text-primary-text"
                    >
                        {student.name}
                    </Link>

                    {student.isVerified && (
                        <BadgeCheck
                            size={18}
                            className="shrink-0 text-blue-500"
                            aria-label="Verified student"
                        />
                    )}
                </div>

                <p className="mt-1 break-all text-sm text-muted">
                    @{student.username}
                </p>

                <div className="mt-4 flex items-start gap-2 text-sm text-secondary">
                    <GraduationCap
                        size={18}
                        className="shrink-0 text-primary-text"
                    />

                    <span>
                        {student.department} · Batch{" "}
                        {student.graduationYear}
                    </span>
                </div>

                {student.company && (
                    <div className="mt-3 flex items-start gap-2 text-sm text-secondary">
                        <BriefcaseBusiness
                            size={17}
                            className="shrink-0 text-primary-text"
                        />

                        <span>
                            {student.jobRole
                                ? `${student.jobRole} at `
                                : ""}
                            {student.company}
                        </span>
                    </div>
                )}

                {placement && (
                    <div className="mt-4">
                        <Badge variant={placement.variant}>
                            {placement.label}
                        </Badge>
                    </div>
                )}

                {student.bio && (
                    <p className="mt-4 line-clamp-2 text-sm leading-6 text-secondary">
                        {student.bio}
                    </p>
                )}

                <div className="my-4 flex flex-wrap gap-2">
                    {student.skills?.slice(0, 4).map((skill) => (
                        <Badge key={skill} variant="network">
                            {skill}
                        </Badge>
                    ))}

                    {student.skills?.length > 4 && (
                        <Badge>
                            +{student.skills.length - 4}
                        </Badge>
                    )}
                </div>

                <Link
                    to={profilePath}
                    className="mt-auto flex items-center justify-center gap-2 rounded-xl network-action px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary hover:text-white"
                >
                    View Profile
                    <ArrowUpRight size={17} />
                </Link>
            </div>
        </Card>
    );
}