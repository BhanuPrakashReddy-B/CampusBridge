const {
    param,
    query
} = require("express-validator");

// ---------------- NOTIFICATION ID VALIDATOR ----------------

const notificationIdValidator = [
    param("id")
        .isMongoId()
        .withMessage("Invalid notification ID")
];

// ---------------- NOTIFICATION LIST VALIDATOR ----------------

const notificationListValidator = [
    query("status")
        .optional()
        .isIn([
            "all",
            "read",
            "unread"
        ])
        .withMessage("Invalid notification status"),

    query("type")
        .optional()
        .isIn([
            "experience_like",
            "experience_comment",
            "comment_reply",
            "question_answer",
            "answer_accepted",
            "message_request",
            "request_accepted"
        ])
        .withMessage("Invalid notification type"),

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
        .withMessage(
            "Limit must be between 1 and 50"
        )
        .toInt()
];

module.exports = {
    notificationIdValidator,
    notificationListValidator
};