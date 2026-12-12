const {
    body,
    param,
    query
} = require("express-validator");

// ---------------- SEND REQUEST VALIDATOR ----------------

const sendRequestValidator = [
    body("receiverId")
        .isMongoId()
        .withMessage("Invalid receiver ID"),

    body("message")
        .isString()
        .withMessage("Message must be a string")
        .bail()
        .trim()
        .isLength({
            min: 5,
            max: 500
        })
        .withMessage(
            "Message must contain 5 to 500 characters"
        )
];

// ---------------- REQUEST ID VALIDATOR ----------------

const requestIdValidator = [
    param("id")
        .isMongoId()
        .withMessage("Invalid message request ID")
];

// ---------------- USER ID VALIDATOR ----------------

const userIdValidator = [
    param("userId")
        .isMongoId()
        .withMessage("Invalid user ID")
];

// ---------------- REQUEST LIST VALIDATOR ----------------

const requestListValidator = [
    query("status")
        .optional()
        .isIn([
            "pending",
            "accepted",
            "rejected",
            "cancelled"
        ])
        .withMessage("Invalid request status"),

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
    sendRequestValidator,
    requestIdValidator,
    userIdValidator,
    requestListValidator
};