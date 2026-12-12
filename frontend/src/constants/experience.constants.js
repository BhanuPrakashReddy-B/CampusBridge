export const EXPERIENCE_PAGE_SIZE = 10;

export const EXPERIENCE_QUERY_KEYS = {
    all: ["experiences"],
    feed: ["experiences", "feed"],
    bookmarks: ["experiences", "bookmarks"],
    details: (id) => ["experiences", "details", id]
};

export const OPPORTUNITY_TYPES = {
    internship: "Internship",
    full_time: "Full Time"
};

export const INTERVIEW_TYPES = {
    on_campus: "On Campus",
    off_campus: "Off Campus",
    referral: "Referral"
};

export const DIFFICULTY_CONFIG = {
    easy: {
        label: "Easy",
        variant: "success"
    },
    medium: {
        label: "Medium",
        variant: "warning"
    },
    hard: {
        label: "Hard",
        variant: "danger"
    }
};

export const RESULT_CONFIG = {
    selected: {
        label: "Selected",
        variant: "success"
    },
    rejected: {
        label: "Not Selected",
        variant: "danger"
    },
    pending: {
        label: "Result Pending",
        variant: "warning"
    }
};