import {
    formatDistanceToNow,
    isValid
} from "date-fns";

// ---------------- FORMAT DATE ----------------

export const formatExperienceDate = (date) => {
    if (!date) return "";

    const parsedDate = new Date(date);

    if (!isValid(parsedDate)) return "";

    return formatDistanceToNow(parsedDate, {
        addSuffix: true
    });
};

// ---------------- FORMAT NUMBERS ----------------

export const formatCount = (count = 0) => {
    return new Intl.NumberFormat("en", {
        notation: "compact",
        maximumFractionDigits: 1
    }).format(count);
};

// ---------------- TRUNCATE DESCRIPTION ----------------

export const truncateDescription = (description = "", limit = 350) => {
    if (description.length <= limit) {
        return description;
    }

    return `${description.slice(0, limit).trimEnd()}...`;
};

// ---------------- GET COMPANY INITIALS ----------------

export const getCompanyInitials = (company = "") => {
    return company
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => word[0].toUpperCase())
        .join("") || "CO";
};

// ---------------- CHECK USER MEMBERSHIP ----------------

export const containsUser = (users, userId) => {
    if (!Array.isArray(users) || !userId) {
        return false;
    }

    return users.some((user) => {
        const id = typeof user === "object"
            ? user?._id
            : user;

        return String(id) === String(userId);
    });
};

// ---------------- NORMALIZE EXPERIENCE ----------------

export const normalizeExperience = (experience, userId) => {
    return {
        ...experience,

        likeCount:
            experience.likeCount ??
            experience.likesCount ??
            experience.likes?.length ??
            0,

        commentCount:
            experience.commentCount ??
            experience.commentsCount ??
            experience.comments?.length ??
            null,

        isLiked:
            experience.isLiked ??
            containsUser(experience.likes, userId),

        isBookmarked:
            experience.isBookmarked ??
            containsUser(experience.bookmarks, userId),

        views: experience.views ?? 0
    };
};