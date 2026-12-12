const {
    body,
    param,
    query
} = require("express-validator");

// ---------------- CONVERSATION ID VALIDATOR ----------------

const conversationIdValidator = [
    param("id")
        .isMongoId()
        .withMessage("Invalid conversation ID")
];

// ---------------- MESSAGE ID VALIDATOR ----------------

const messageIdValidator = [
    param("messageId")
        .isMongoId()
        .withMessage("Invalid message ID")
];

// ---------------- SEND MESSAGE VALIDATOR ----------------

const sendMessageValidator = [
    body("content")
        .isString()
        .withMessage("Message must be a string")
        .bail()
        .trim()
        .isLength({
            min: 1,
            max: 3000
        })
        .withMessage(
            "Message must contain 1 to 3000 characters"
        )
];

// ---------------- CONVERSATION LIST VALIDATOR ----------------

const conversationListValidator = [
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

// ---------------- MESSAGE HISTORY VALIDATOR ----------------

const messageHistoryValidator = [
    query("before")
        .optional()
        .isMongoId()
        .withMessage("Invalid message cursor"),

    query("limit")
        .optional()
        .isInt({
            min: 1,
            max: 100
        })
        .withMessage(
            "Limit must be between 1 and 100"
        )
        .toInt()
];

// ---------------- MARK READ VALIDATOR ----------------

const markReadValidator = [
    body("messageId")
        .isMongoId()
        .withMessage("Invalid last read message ID")
];

module.exports = {
    conversationIdValidator,
    messageIdValidator,
    sendMessageValidator,
    conversationListValidator,
    messageHistoryValidator,
    markReadValidator
};