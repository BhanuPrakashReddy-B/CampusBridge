const { body, param, query } = require("express-validator");

// ---------------- SOURCE ID ----------------

const sourceIdValidator = [
    param("id")
        .isMongoId()
        .withMessage("Invalid knowledge source ID")
];

// ---------------- PDF UPLOAD ----------------

const uploadPDFValidator = [
    body("title")
        .optional()
        .isString()
        .withMessage("Title must be a string")
        .bail()
        .trim()
        .isLength({ min: 1, max: 300 })
        .withMessage("Title must contain 1 to 300 characters")
];

// ---------------- WEBSITE UPLOAD ----------------

const addWebsiteValidator = [
    ...uploadPDFValidator,

    body("url")
        .isString()
        .withMessage("Website URL is required")
        .bail()
        .trim()
        .isLength({ min: 1, max: 2048 })
        .bail()
        .isURL({
            protocols: ["https"],
            require_protocol: true,
            require_valid_protocol: true,
            disallow_auth: true
        })
        .withMessage("A valid HTTPS URL is required")
];

// ---------------- SOURCE FILTERS ----------------

const sourceListValidator = [
    query("sourceType")
        .optional()
        .isIn(["university_pdf", "university_website"])
        .withMessage("Invalid source type"),

    query("status")
        .optional()
        .isIn([
            "pending",
            "indexing",
            "indexed",
            "failed",
            "deleting",
            "deletion_failed"
        ])
        .withMessage("Invalid indexing status"),

    query("page")
        .optional()
        .isInt({ min: 1, max: 10000 })
        .withMessage("Invalid page")
        .toInt(),

    query("limit")
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage("Invalid limit")
        .toInt()
];

// ---------------- COMMUNITY SYNCHRONIZATION ----------------

const communitySyncValidator = [
    body("sourceType")
        .optional()
        .isIn([
            "all",
            "interview_experience",
            "community_question",
            "community_answer"
        ])
        .withMessage("Invalid community source type"),

    body("cursor")
        .optional({ nullable: true })
        .isMongoId()
        .withMessage("Invalid synchronization cursor"),

    body("limit")
        .optional()
        .isInt({ min: 1, max: 50 })
        .withMessage("Limit must be between 1 and 50")
        .toInt()
];

module.exports = {
    sourceIdValidator,
    uploadPDFValidator,
    addWebsiteValidator,
    sourceListValidator,
    communitySyncValidator
};