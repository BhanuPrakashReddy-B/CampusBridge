import { Link, generatePath } from "react-router-dom";
import { motion as Motion } from "framer-motion";

import {
    Heart,
    MessageCircle,
    Bookmark,
    Eye,
    LoaderCircle
} from "lucide-react";

import { ROUTES } from "../../constants/route.constants";

import {
    useLikeExperience,
    useBookmarkExperience
} from "../../hooks/useExperiences";

import { formatCount } from "../../utils/experienceUtils";
import { cn } from "../../utils/cn";

const actionClassName =
    "flex items-center justify-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors hover:bg-surface-hover sm:px-3";

export default function ExperienceActions({ experience }) {
    const likeMutation = useLikeExperience();
    const bookmarkMutation = useBookmarkExperience();

    const experienceId = experience._id;

    const detailsPath = generatePath(
        ROUTES.EXPERIENCE_DETAILS,
        { id: experienceId }
    );

    // ---------------- LIKE ----------------

    const handleLike = () => {
        likeMutation.mutate({
            id: experienceId,
            isLiked: experience.isLiked
        });
    };

    // ---------------- BOOKMARK ----------------

    const handleBookmark = () => {
        bookmarkMutation.mutate({
            id: experienceId,
            isBookmarked: experience.isBookmarked
        });
    };

    return (
        <div className="feature-subpanel flex items-center gap-1 border-t border-border pt-3 sm:gap-3">

            {/* LIKE BUTTON */}

            <Motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={handleLike}
                disabled={likeMutation.isPending}
                aria-label={
                    experience.isLiked
                        ? "Unlike experience"
                        : "Like experience"
                }
                aria-pressed={experience.isLiked}
                className={cn(
                    actionClassName,
                    experience.isLiked
                        ? "text-rose-500"
                        : "text-muted hover:text-rose-500",
                    "disabled:opacity-60"
                )}
            >
                {likeMutation.isPending ? (
                    <LoaderCircle
                        size={20}
                        className="animate-spin"
                    />
                ) : (
                    <Heart
                        size={20}
                        fill={
                            experience.isLiked
                                ? "currentColor"
                                : "none"
                        }
                    />
                )}

                <span>{formatCount(experience.likeCount)}</span>
            </Motion.button>

            {/* COMMENTS */}

            <Link
                to={`${detailsPath}#comments`}
                aria-label="View comments"
                className={cn(
                    actionClassName,
                    "text-muted hover:text-primary-text"
                )}
            >
                <MessageCircle size={20} />

                {experience.commentCount !== null && (
                    <span>
                        {formatCount(experience.commentCount)}
                    </span>
                )}
            </Link>

            {/* VIEWS */}

            <div
                aria-label={`${experience.views} views`}
                className="flex items-center gap-2 px-2 text-sm text-muted"
            >
                <Eye size={19} />

                <span>{formatCount(experience.views)}</span>
            </div>

            {/* BOOKMARK BUTTON */}

            <Motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={handleBookmark}
                disabled={bookmarkMutation.isPending}
                aria-label={
                    experience.isBookmarked
                        ? "Remove bookmark"
                        : "Bookmark experience"
                }
                aria-pressed={experience.isBookmarked}
                className={cn(
                    actionClassName,
                    "ml-auto disabled:opacity-60",
                    experience.isBookmarked
                        ? "text-amber-500"
                        : "text-muted hover:text-amber-500"
                )}
            >
                {bookmarkMutation.isPending ? (
                    <LoaderCircle
                        size={21}
                        className="animate-spin"
                    />
                ) : (
                    <Bookmark
                        size={21}
                        fill={
                            experience.isBookmarked
                                ? "currentColor"
                                : "none"
                        }
                    />
                )}
            </Motion.button>
        </div>
    );
}