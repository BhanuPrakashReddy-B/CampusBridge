const {
    body,
    param,
    query
} = require("express-validator");

const CATEGORIES = [
    "placements",
    "internships",
    "dsa",
    "development",
    "ai_ml",
    "academics",
    "career_guidance",
    "others"
];

// ---------------- CREATE QUESTION VALIDATOR ----------------

const createQuestionValidator = [
    body("title")
        .isString()
        .withMessage("Title must be a string")
        .bail()
        .trim()
        .isLength({
            min: 10,
            max: 200
        })
        .withMessage(
            "Title must contain 10 to 200 characters"
        ),

    body("description")
        .isString()
        .withMessage("Description must be a string")
        .bail()
        .trim()
        .isLength({
            min: 20,
            max: 10000
        })
        .withMessage(
            "Description must contain 20 to 10000 characters"
        ),

    body("category")
        .isIn(CATEGORIES)
        .withMessage("Invalid question category"),

    body("tags")
        .optional()
        .isArray({
            max: 10
        })
        .withMessage("Maximum 10 tags are allowed"),

    body("tags.*")
        .isString()
        .withMessage("Each tag must be a string")
        .bail()
        .trim()
        .isLength({
            min: 1,
            max: 30
        })
        .withMessage(
            "Each tag must contain 1 to 30 characters"
        )
];

// ---------------- UPDATE QUESTION VALIDATOR ----------------

const updateQuestionValidator = [
    body("title")
        .optional()
        .isString()
        .withMessage("Title must be a string")
        .bail()
        .trim()
        .isLength({
            min: 10,
            max: 200
        })
        .withMessage(
            "Title must contain 10 to 200 characters"
        ),

    body("description")
        .optional()
        .isString()
        .withMessage("Description must be a string")
        .bail()
        .trim()
        .isLength({
            min: 20,
            max: 10000
        })
        .withMessage(
            "Description must contain 20 to 10000 characters"
        ),

    body("category")
        .optional()
        .isIn(CATEGORIES)
        .withMessage("Invalid question category"),

    body("tags")
        .optional()
        .isArray({
            max: 10
        })
        .withMessage("Maximum 10 tags are allowed"),

    body("tags.*")
        .isString()
        .withMessage("Each tag must be a string")
        .bail()
        .trim()
        .isLength({
            min: 1,
            max: 30
        })
        .withMessage(
            "Each tag must contain 1 to 30 characters"
        )
];

// ---------------- QUESTION ID VALIDATOR ----------------

const questionIdValidator = [
    param("id")
        .isMongoId()
        .withMessage("Invalid question ID")
];

// ---------------- PAGINATION VALIDATOR ----------------

const paginationValidator = [
    query("page")
        .optional()
        .isInt({
            min: 1,
            max: 10000
        })
        .withMessage("Invalid page number")
        .toInt(),

    query("limit")
        .optional()
        .isInt({
            min: 1,
            max: 50
        })
        .withMessage(
            "Limit must be between 1 and 50"
        )
];

// ---------------- SEARCH QUESTION VALIDATOR ----------------

const searchQuestionValidator = [
    ...paginationValidator,

    query("search")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({
            max: 100
        })
        .withMessage(
            "Search cannot exceed 100 characters"
        ),

    query("category")
        .optional()
        .isIn(CATEGORIES)
        .withMessage("Invalid question category"),

    query("tag")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({
            min: 1,
            max: 30
        })
        .withMessage("Invalid tag"),

    query("status")
        .optional()
        .isIn([
            "solved",
            "unsolved",
            "unanswered"
        ])
        .withMessage("Invalid question status"),

    query("sort")
        .optional()
        .isIn([
            "latest",
            "oldest",
            "popular",
            "top"
        ])
        .withMessage("Invalid sorting option")
];

// ---------------- ANSWER LIST VALIDATOR ----------------

const answerListValidator = [
    ...paginationValidator,

    query("sort")
        .optional()
        .isIn([
            "latest",
            "oldest",
            "top"
        ])
        .withMessage("Invalid answer sorting option")
];

module.exports = {
    createQuestionValidator,
    updateQuestionValidator,
    questionIdValidator,
    paginationValidator,
    searchQuestionValidator,
    answerListValidator
};