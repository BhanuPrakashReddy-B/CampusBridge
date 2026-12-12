export const DEPARTMENTS = [
    "Computer Science and Engineering",
    "Computer Science and Engineering (AI & Data Science)",
    "Computer Science and Engineering (AI & ML)",
    "Information Technology",
    "Electronics and Communication Engineering",
    "Electrical and Electronics Engineering",
    "Mechanical Engineering",
    "Civil Engineering",
    "Chemical Engineering",
    "Biotechnology",
    "Other"
];

const currentYear = new Date().getFullYear();

export const GRADUATION_YEARS = Array.from(
    { length: 12 },
    (_, index) => currentYear - 5 + index
);

export const LOGIN_DEFAULT_VALUES = {
    identifier: "",
    password: ""
};

export const REGISTER_DEFAULT_VALUES = {
    name: "",
    username: "",
    email: "",
    department: "",
    customDepartment: "",
    graduationYear: "",
    password: "",
    confirmPassword: ""
};