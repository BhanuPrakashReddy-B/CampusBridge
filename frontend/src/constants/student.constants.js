export const STUDENT_PAGE_SIZE = 12;

export const STUDENT_QUERY_KEYS = {
    all: ["students"],
    search: (filters) => ["students", "search", filters],
    profile: (id) => ["students", "profile", id],
    me: ["students", "me"]
};

export const PLACEMENT_STATUS = {
    not_placed: {
        label: "Seeking Opportunities",
        variant: "default"
    },
    internship: {
        label: "Internship",
        variant: "info"
    },
    placed: {
        label: "Placed",
        variant: "success"
    }
};

export const STUDENT_RELATIONS = [
    { value: "", label: "All Students" },
    { value: "senior", label: "Seniors" },
    { value: "same_batch", label: "Same Batch" },
    { value: "junior", label: "Juniors" }
];

export const DEFAULT_STUDENT_FILTERS = {
    search: "",
    department: "",
    graduationYear: "",
    placementStatus: "",
    relation: "",
    company: "",
    skill: ""
};

export const getStudentRelation = (student, currentUser) => {
    const studentYear = Number(student?.graduationYear);
    const currentYear = Number(currentUser?.graduationYear);

    if (!studentYear || !currentYear) return null;

    if (studentYear < currentYear) return "Senior";
    if (studentYear > currentYear) return "Junior";

    return "Same Batch";
};