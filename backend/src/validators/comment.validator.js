const { body, param } = require("express-validator");

// ---------------- CREATE COMMENT VALIDATOR ----------------

const createCommentValidator = [
    body("content")
        .isString()
        .withMessage("Comment must be a string")
        .bail()
        .trim()
        .isLength({ min: 1, max: 2000 })
        .withMessage(
            "Comment must contain 1 to 2000 characters"
        ),

    body("parentComment")
        .optional({ values: "null" })
        .isMongoId()
        .withMessage("Invalid parent comment ID")
];

// ---------------- UPDATE COMMENT VALIDATOR ----------------

const updateCommentValidator = [
    body("content")
        .isString()
        .withMessage("Comment must be a string")
        .bail()
        .trim()
        .isLength({ min: 1, max: 2000 })
        .withMessage(
            "Comment must contain 1 to 2000 characters"
        )
];

// ---------------- COMMENT ID VALIDATOR ----------------

const commentIdValidator = [
    param("commentId")
        .isMongoId()
        .withMessage("Invalid comment ID")
];

module.exports = {
    createCommentValidator,
    updateCommentValidator,
    commentIdValidator
};