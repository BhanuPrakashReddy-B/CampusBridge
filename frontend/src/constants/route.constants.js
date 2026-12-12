export const ROUTES = {
    LANDING: "/",
    LOGIN: "/login",
    REGISTER: "/register",

    // ---------------- STUDENT ROUTES ----------------

    HOME: "/home",
    ABOUT: "/about",

    EXPERIENCES: "/experiences",
    CREATE_EXPERIENCE: "/experiences/create",
    EXPERIENCE_DETAILS: "/experiences/:id",
    EDIT_EXPERIENCE: "/experiences/:id/edit",
    MY_EXPERIENCES: "/experiences/my",

    QUESTIONS: "/questions",
    CREATE_QUESTION: "/questions/create",
    QUESTION_DETAILS: "/questions/:id",
    EDIT_QUESTION: "/questions/:id/edit",
    MY_QUESTIONS: "/questions/my",

    STUDENTS: "/students",
    STUDENT_PROFILE: "/students/:id",

    MESSAGES: "/messages",
    CONVERSATION: "/messages/:id",
    MESSAGE_REQUESTS: "/message-requests",

    NOTIFICATIONS: "/notifications",
    BOOKMARKS: "/bookmarks",

    RESUME_ANALYZER: "/resume-analyzer",
    AI_ASSISTANT: "/ai-assistant",
    AI_CONVERSATION: "/ai-assistant/:id",

    PROFILE: "/profile",
    EDIT_PROFILE: "/profile/edit",
    SETTINGS: "/settings",

    // ---------------- ADMIN ROUTES ----------------

    ADMIN: "/admin",
    ADMIN_USERS: "/admin/users",
    ADMIN_REPORTS: "/admin/reports",
    ADMIN_KNOWLEDGE: "/admin/knowledge",

    // ---------------- ERROR ROUTES ----------------

    FORBIDDEN: "/403",
    NOT_FOUND: "*"
};