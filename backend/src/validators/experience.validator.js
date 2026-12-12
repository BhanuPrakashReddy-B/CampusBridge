const { body, param, query } = require("express-validator");

// ---------------- EXPERIENCE VALIDATION FIELDS ----------------

const experienceFields = (isUpdate = false) => {
    const field = (name) => {
        return isUpdate
            ? body(name).optional()
            : body(name);
    };

    return [
        field("title")
            .isString()
            .bail()
            .trim()
            .isLength({ min: 5, max: 200 })
            .withMessage("Title must contain 5 to 200 characters"),

        field("company")
            .isString()
            .bail()
            .trim()
            .isLength({ min: 1, max: 100 })
            .withMessage("Enter a valid company name"),

        field("jobRole")
            .isString()
            .bail()
            .trim()
            .isLength({ min: 1, max: 100 })
            .withMessage("Enter a valid job role"),

        field("opportunityType")
            .isIn(["internship", "full_time"])
            .withMessage("Invalid opportunity type"),

        field("interviewType")
            .isIn(["on_campus", "off_campus", "referral"])
            .withMessage("Invalid interview type"),

        field("interviewDate")
            .isISO8601({ strict: true })
            .withMessage("Enter a valid interview date")
            .bail()
            .custom((value) => {
                if (new Date(value) > new Date()) {
                    throw new Error(
                        "Interview date cannot be in the future"
                    );
                }

                return true;
            })
            .toDate(),

        field("difficulty")
            .isIn(["easy", "medium", "hard"])
            .withMessage("Invalid difficulty level"),

        field("result")
            .isIn(["selected", "rejected", "pending"])
            .withMessage("Invalid interview result"),

        field("description")
            .isString()
            .bail()
            .trim()
            .isLength({ min: 20, max: 10000 })
            .withMessage(
                "Description must contain 20 to 10000 characters"
            ),

        body("rounds")
            .optional()
            .isArray({ max: 10 })
            .withMessage("Maximum 10 interview rounds are allowed"),

        body("rounds.*")
            .isObject({ strict: true })
            .withMessage("Each round must be an object"),

        body("rounds.*.roundName")
            .isString()
            .bail()
            .trim()
            .isLength({ min: 1, max: 100 })
            .withMessage("Enter a valid round name"),

        body("rounds.*.description")
            .isString()
            .bail()
            .trim()
            .isLength({ min: 1, max: 3000 })
            .withMessage("Enter a valid round description"),

        body("rounds.*.duration")
            .optional()
            .isString()
            .bail()
            .trim()
            .isLength({ max: 100 }),

        body("rounds.*.questions")
            .optional()
            .isArray({ max: 30 })
            .withMessage("Maximum 30 questions per round are allowed"),

        body("rounds.*.questions.*")
            .isString()
            .bail()
            .trim()
            .isLength({ min: 1, max: 1000 })
            .withMessage("Invalid interview question"),

        body("preparationTips")
            .optional()
            .isString()
            .bail()
            .trim()
            .isLength({ max: 5000 })
            .withMessage("Preparation tips cannot exceed 5000 characters"),

        body("tags")
            .optional()
            .isArray({ max: 15 })
            .withMessage("Maximum 15 tags are allowed"),

        body("tags.*")
            .isString()
            .bail()
            .trim()
            .toLowerCase()
            .isLength({ min: 1, max: 50 })
            .withMessage("Invalid tag")
    ];
};

// ---------------- CREATE EXPERIENCE VALIDATOR ----------------

const createExperienceValidator = experienceFields();

// ---------------- UPDATE EXPERIENCE VALIDATOR ----------------

const updateExperienceValidator = experienceFields(true);

// ---------------- EXPERIENCE ID VALIDATOR ----------------

const experienceIdValidator = [
    param("id")
        .isMongoId()
        .withMessage("Invalid experience ID")
];

// ---------------- PAGINATION VALIDATOR ----------------

const paginationValidator = [
    query("page")
        .optional()
        .isInt({ min: 1, max: 1000 })
        .withMessage("Invalid page number")
        .toInt(),

    query("limit")
        .optional()
        .isInt({ min: 1, max: 50 })
        .withMessage("Limit must be between 1 and 50")
        .toInt()
];

// ---------------- SEARCH EXPERIENCE VALIDATOR ----------------

const searchExperienceValidator = [
    query("search")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 100 }),

    query("company")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 100 }),

    query("jobRole")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 100 }),

    query("opportunityType")
        .optional()
        .isIn(["internship", "full_time"])
        .withMessage("Invalid opportunity type"),

    query("interviewType")
        .optional()
        .isIn(["on_campus", "off_campus", "referral"])
        .withMessage("Invalid interview type"),

    query("difficulty")
        .optional()
        .isIn(["easy", "medium", "hard"])
        .withMessage("Invalid difficulty level"),

    query("result")
        .optional()
        .isIn(["selected", "rejected", "pending"])
        .withMessage("Invalid interview result"),

    query("tag")
        .optional()
        .isString()
        .bail()
        .trim()
        .toLowerCase()
        .isLength({ max: 50 }),

    query("sort")
        .optional()
        .isIn(["latest", "oldest", "popular"])
        .withMessage("Invalid sorting option"),

    ...paginationValidator
];

module.exports = {
    createExperienceValidator,
    updateExperienceValidator,
    experienceIdValidator,
    searchExperienceValidator,
    paginationValidator
};