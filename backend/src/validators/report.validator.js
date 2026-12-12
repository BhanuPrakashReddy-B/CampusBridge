const {
    body,
    param,
    query
} = require("express-validator");

const TARGET_TYPES = [
    "Experience",
    "Question",
    "Answer",
    "Comment",
    "User"
];

const REPORT_REASONS = [
    "spam",
    "harassment",
    "inappropriate_content",
    "false_information",
    "privacy_violation",
    "impersonation",
    "other"
];

// ---------------- CREATE REPORT VALIDATOR ----------------

const createReportValidator = [
    body("targetType")
        .isIn(TARGET_TYPES)
        .withMessage("Invalid report target type"),

    body("targetId")
        .isMongoId()
        .withMessage("Invalid target ID"),

    body("reason")
        .isIn(REPORT_REASONS)
        .withMessage("Invalid report reason"),

    body("description")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({
            max: 2000
        })
        .withMessage(
            "Description cannot exceed 2000 characters"
        ),

    body("description")
        .if(body("reason").equals("other"))
        .isString()
        .bail()
        .trim()
        .isLength({
            min: 10,
            max: 2000
        })
        .withMessage(
            "Please explain your reason for reporting"
        )
];

// ---------------- REPORT ID VALIDATOR ----------------

const reportIdValidator = [
    param("id")
        .isMongoId()
        .withMessage("Invalid report ID")
];

// ---------------- REPORT LIST VALIDATOR ----------------

const reportListValidator = [
    query("status")
        .optional()
        .isIn([
            "pending",
            "resolved",
            "dismissed"
        ])
        .withMessage("Invalid report status"),

    query("targetType")
        .optional()
        .isIn(TARGET_TYPES)
        .withMessage("Invalid target type"),

    query("reason")
        .optional()
        .isIn(REPORT_REASONS)
        .withMessage("Invalid report reason"),

    query("page")
        .optional()
        .isInt({
            min: 1,
            max: 1000
        })
        .withMessage("Invalid page number")
        .toInt(),

    query("limit")
        .optional()
        .isInt({
            min: 1,
            max: 50
        })
        .withMessage("Invalid limit")
        .toInt()
];

// ---------------- REVIEW REPORT VALIDATOR ----------------

const reviewReportValidator = [
    body("status")
        .isIn([
            "resolved",
            "dismissed"
        ])
        .withMessage("Invalid review status"),

    body("adminNote")
        .isString()
        .bail()
        .trim()
        .isLength({
            min: 10,
            max: 2000
        })
        .withMessage(
            "Admin note must contain 10 to 2000 characters"
        )
];

module.exports = {
    createReportValidator,
    reportIdValidator,
    reportListValidator,
    reviewReportValidator
};