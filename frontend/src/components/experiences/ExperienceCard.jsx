import { Link, generatePath } from "react-router-dom";

import {
    ArrowRight,
    CalendarDays,
    Layers,
    GraduationCap
} from "lucide-react";

import { useAuth } from "../../hooks/useAuth";
import { ROUTES } from "../../constants/route.constants";

import {
    OPPORTUNITY_TYPES,
    INTERVIEW_TYPES,
    DIFFICULTY_CONFIG,
    RESULT_CONFIG
} from "../../constants/experience.constants";

import {
    formatExperienceDate,
    truncateDescription,
    getCompanyInitials
} from "../../utils/experienceUtils";

import Card from "../ui/Card";
import Avatar from "../ui/Avatar";
import Badge from "../ui/Badge";
import ExperienceActions from "./ExperienceActions";

const companyColors = [
    "bg-indigo-700",
    "bg-emerald-700",
    "bg-blue-700",
    "bg-violet-700",
    "bg-teal-700",
    "bg-rose-700"
];

const getCompanyColor = (company = "") => {
    const hash = Array.from(company).reduce(
        (total, character) => total + character.charCodeAt(0),
        0
    );

    return companyColors[hash % companyColors.length];
};

export default function ExperienceCard({ experience }) {
    const { user } = useAuth();

    const author = experience.author;

    const authorName = author?.name || "Student";

    const difficulty = DIFFICULTY_CONFIG[experience.difficulty];
    const result = RESULT_CONFIG[experience.result];

    const isSenior = Boolean(
        author?.graduationYear &&
        user?.graduationYear &&
        Number(author.graduationYear) <
            Number(user.graduationYear)
    );

    const detailsPath = generatePath(
        ROUTES.EXPERIENCE_DETAILS,
        { id: experience._id }
    );

    const authorPath = author?._id
        ? generatePath(
            ROUTES.STUDENT_PROFILE,
            { id: author._id }
        )
        : null;

    const authorInfo = [
        author?.department,
        author?.graduationYear
            ? `Batch ${author.graduationYear}`
            : null
    ].filter(Boolean).join(" · ");

    const interviewDate = experience.interviewDate
        ? new Date(experience.interviewDate)
        : null;

    const formattedInterviewDate =
        interviewDate && !Number.isNaN(interviewDate.getTime())
            ? interviewDate.toLocaleDateString("en-IN", {
                month: "short",
                year: "numeric"
            })
            : null;

    return (
        <Card className="feature-content-card space-y-4 p-4 sm:space-y-5 sm:p-6">

            {/* AUTHOR INFORMATION */}

            <div className="flex items-start gap-3">
                {authorPath ? (
                    <Link to={authorPath}>
                        <Avatar
                            src={author?.avatar}
                            name={authorName}
                            size="md"
                        />
                    </Link>
                ) : (
                    <Avatar name={authorName} size="md" />
                )}

                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        {authorPath ? (
                            <Link
                                to={authorPath}
                                className="font-semibold hover:text-primary-text hover:underline"
                            >
                                {authorName}
                            </Link>
                        ) : (
                            <span className="font-semibold">
                                {authorName}
                            </span>
                        )}

                        {isSenior && (
                            <Badge variant="career">
                                <GraduationCap size={13} />
                                Senior
                            </Badge>
                        )}
                    </div>

                    {authorInfo && (
                        <p className="mt-1 text-xs leading-relaxed text-secondary">
                            {authorInfo}
                        </p>
                    )}

                    <p className="mt-1 text-xs text-muted">
                        {formatExperienceDate(experience.createdAt)}
                    </p>
                </div>
            </div>

            {/* COMPANY INFORMATION */}

            <Link
                to={detailsPath}
                className="group block rounded-2xl border border-border bg-surface-secondary p-4 transition-colors hover:border-primary/40"
            >
                <div className="flex items-center gap-3 sm:gap-4">
                    <div
                        className={`flex size-13 shrink-0 items-center justify-center rounded-xl text-lg font-bold text-white sm:size-15 ${getCompanyColor(experience.company)}`}
                    >
                        {getCompanyInitials(experience.company)}
                    </div>

                    <div className="min-w-0 flex-1">
                        <h2 className="wrap-break-word text-lg font-bold transition-colors group-hover:text-primary-text sm:text-xl">
                            {experience.company}
                        </h2>

                        <p className="mt-1 wrap-break-word text-sm text-secondary">
                            {experience.jobRole}
                        </p>
                    </div>

                    {result && (
                        <div className="hidden sm:block">
                            <Badge variant={result.variant}>
                                {result.label}
                            </Badge>
                        </div>
                    )}
                </div>
            </Link>

            {/* EXPERIENCE BADGES */}

            <div className="flex flex-wrap items-center gap-2">
                {OPPORTUNITY_TYPES[experience.opportunityType] && (
                    <Badge variant="info">
                        {OPPORTUNITY_TYPES[experience.opportunityType]}
                    </Badge>
                )}

                {INTERVIEW_TYPES[experience.interviewType] && (
                    <Badge variant="default">
                        {INTERVIEW_TYPES[experience.interviewType]}
                    </Badge>
                )}

                {difficulty && (
                    <Badge variant={difficulty.variant}>
                        {difficulty.label}
                    </Badge>
                )}

                {result && (
                    <div className="sm:hidden">
                        <Badge variant={result.variant}>
                            {result.label}
                        </Badge>
                    </div>
                )}
            </div>

            {/* EXPERIENCE DESCRIPTION */}

            <div>
                <Link
                    to={detailsPath}
                    className="text-base font-bold leading-relaxed hover:text-primary-text sm:text-lg"
                >
                    {experience.title}
                </Link>

                <p className="mt-2 whitespace-pre-line wrap-break-word text-sm leading-7 text-secondary">
                    {truncateDescription(experience.description)}
                </p>
            </div>

            {/* INTERVIEW METADATA */}

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
                {formattedInterviewDate && (
                    <div className="flex items-center gap-2">
                        <CalendarDays size={15} />
                        {formattedInterviewDate}
                    </div>
                )}

                {experience.rounds?.length > 0 && (
                    <div className="flex items-center gap-2">
                        <Layers size={15} />

                        {experience.rounds.length} Interview{" "}
                        {experience.rounds.length === 1
                            ? "Round"
                            : "Rounds"
                        }
                    </div>
                )}
            </div>

            {/* TAGS */}

            {experience.tags?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {experience.tags.slice(0, 6).map((tag, index) => (
                        <span
                            key={`${tag}-${index}`}
                            className="max-w-full truncate rounded-lg bg-primary-soft px-2.5 py-1 text-xs font-medium text-primary-text"
                        >
                            #{tag}
                        </span>
                    ))}

                    {experience.tags.length > 6 && (
                        <span className="px-2 py-1 text-xs text-muted">
                            +{experience.tags.length - 6} more
                        </span>
                    )}
                </div>
            )}

            {/* READ MORE */}

            <Link
                to={detailsPath}
                className="group inline-flex items-center gap-2 text-sm font-semibold text-primary-text hover:underline"
            >
                Read full experience

                <ArrowRight
                    size={17}
                    className="transition-transform group-hover:translate-x-1"
                />
            </Link>

            {/* INTERACTION BUTTONS */}

            <ExperienceActions experience={experience} />
        </Card>
    );
}