import { useNavigate } from "react-router-dom";

import {
    GraduationCap,
    BadgeCheck,
    CodeXml as Github,
    BriefcaseBusiness as Linkedin,
    Pencil
} from "lucide-react";

import { useAuth } from "../../hooks/useAuth";
import { ROUTES } from "../../constants/route.constants";

import {
    PLACEMENT_STATUS,
    getStudentRelation
} from "../../constants/student.constants";

import Avatar from "../ui/Avatar";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import Card from "../ui/Card";
import ConnectionButton from "../chat/ConnectionButton";

// ---------------- VALIDATE SOCIAL LINKS ----------------

const getSocialLink = (value, allowedDomain) => {
    if (!value) return null;

    try {
        const url = new URL(value);

        const validDomain =
            url.hostname === allowedDomain ||
            url.hostname === `www.${allowedDomain}`;

        if (url.protocol !== "https:" || !validDomain) {
            return null;
        }

        return url.href;
    } catch {
        return null;
    }
};

export default function ProfileHeader({
    student,
    isOwnProfile = false
}) {
    const navigate = useNavigate();
    const { user } = useAuth();

    const relation = getStudentRelation(student, user);

    const placement =
        PLACEMENT_STATUS[student.placementStatus];

    const github = getSocialLink(
        student.github,
        "github.com"
    );

    const linkedin = getSocialLink(
        student.linkedin,
        "linkedin.com"
    );

    return (
        <Card className="feature-panel overflow-hidden">
            <div className="profile-cover relative h-32 overflow-hidden sm:h-48">
                <div className="absolute -right-12 -top-20 size-64 rounded-full border border-white/10" />
                <div className="absolute right-12 top-12 size-48 rounded-full bg-white/5" />

                <div className="absolute left-6 top-6 text-sm font-semibold text-white/80">
                    CampusBridge
                </div>
            </div>

            <div className="px-5 pb-6 sm:px-8 sm:pb-8">
                <div className="-mt-12 relative flex flex-wrap items-end justify-between gap-4">
                    <div className="rounded-full border-4 border-surface shadow-lg">
                        <Avatar
                            src={student.avatar}
                            name={student.name}
                            size="xl"
                        />
                    </div>

                    {isOwnProfile ? (
                        <Button
                            variant="success"
                            leftIcon={<Pencil size={17} />}
                            onClick={() =>
                                navigate(ROUTES.EDIT_PROFILE)
                            }
                        >
                            Edit Profile
                        </Button>
                    ) : (
                        <ConnectionButton student={student} />
                    )}
                </div>

                <div className="mt-5">
                    <div className="flex flex-wrap items-center gap-2">
                        <h1 className="text-2xl font-extrabold sm:text-3xl">
                            {student.name}
                        </h1>

                        {student.isVerified && (
                            <BadgeCheck
                                size={23}
                                className="text-blue-500"
                                aria-label="Verified student"
                            />
                        )}
                    </div>

                    <p className="mt-1 text-sm text-muted">
                        @{student.username}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-secondary">
                        <GraduationCap size={19} />

                        {student.department} · Batch{" "}
                        {student.graduationYear}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                        {placement && (
                            <Badge variant={placement.variant}>
                                {placement.label}
                            </Badge>
                        )}

                        {!isOwnProfile && relation && (
                            <Badge variant="career">
                                {relation}
                            </Badge>
                        )}
                    </div>

                    {student.bio && (
                        <p className="mt-5 max-w-3xl whitespace-pre-line wrap-break-word text-sm leading-7 text-secondary">
                            {student.bio}
                        </p>
                    )}

                    <div className="mt-5 flex flex-wrap gap-3">
                        {github && (
                            <a
                                href={github}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-surface-hover"
                            >
                                <Github size={18} />
                                GitHub
                            </a>
                        )}

                        {linkedin && (
                            <a
                                href={linkedin}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-surface-hover"
                            >
                                <Linkedin
                                    size={18}
                                    className="text-blue-500"
                                />
                                LinkedIn
                            </a>
                        )}
                    </div>
                </div>
            </div>
        </Card>
    );
}