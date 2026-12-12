const { body, param, query } = require("express-validator");

// ---------------- CONVERSATION ID ----------------

const conversationIdValidator = [
    param("id")
        .isMongoId()
        .withMessage("Invalid conversation ID")
];

// ---------------- CREATE CONVERSATION ----------------

const createConversationValidator = [
    body("title")
        .optional()
        .isString()
        .withMessage("Title must be a string")
        .bail()
        .trim()
        .isLength({ min: 1, max: 100 })
        .withMessage("Title must contain 1 to 100 characters")
];

// ---------------- RENAME CONVERSATION ----------------

const renameConversationValidator = [
    ...conversationIdValidator,

    body("title")
        .isString()
        .withMessage("Title must be a string")
        .bail()
        .trim()
        .isLength({ min: 1, max: 100 })
        .withMessage("Title must contain 1 to 100 characters")
];

// ---------------- SEND MESSAGE ----------------

const sendMessageValidator = [
    ...conversationIdValidator,

    body("question")
        .isString()
        .withMessage("Question must be a string")
        .bail()
        .trim()
        .isLength({ min: 1, max: 2000 })
        .withMessage("Question must contain 1 to 2000 characters")
];

// ---------------- CONVERSATION PAGINATION ----------------

const conversationPaginationValidator = [
    query("page")
        .optional()
        .isInt({ min: 1, max: 10000 })
        .withMessage("Invalid page number")
        .toInt(),

    query("limit")
        .optional()
        .isInt({ min: 1, max: 50 })
        .withMessage("Limit must be between 1 and 50")
        .toInt()
];

// ---------------- MESSAGE PAGINATION ----------------

const messagePaginationValidator = [
    ...conversationIdValidator,

    query("before")
        .optional()
        .isInt({ min: 1, max: Number.MAX_SAFE_INTEGER })
        .withMessage("Invalid message cursor")
        .toInt(),

    query("limit")
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage("Limit must be between 1 and 100")
        .toInt()
];

module.exports = {
    conversationIdValidator,
    createConversationValidator,
    renameConversationValidator,
    sendMessageValidator,
    conversationPaginationValidator,
    messagePaginationValidator
};