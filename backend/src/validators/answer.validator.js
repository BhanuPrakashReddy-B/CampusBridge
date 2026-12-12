const {
    body,
    param
} = require("express-validator");

// ---------------- CREATE ANSWER VALIDATOR ----------------

const createAnswerValidator = [
    body("content")
        .isString()
        .withMessage("Answer must be a string")
        .bail()
        .trim()
        .isLength({
            min: 10,
            max: 10000
        })
        .withMessage(
            "Answer must contain 10 to 10000 characters"
        )
];

// ---------------- UPDATE ANSWER VALIDATOR ----------------

const updateAnswerValidator = [
    body("content")
        .isString()
        .withMessage("Answer must be a string")
        .bail()
        .trim()
        .isLength({
            min: 10,
            max: 10000
        })
        .withMessage(
            "Answer must contain 10 to 10000 characters"
        )
];

// ---------------- ANSWER ID VALIDATOR ----------------

const answerIdValidator = [
    param("answerId")
        .isMongoId()
        .withMessage("Invalid answer ID")
];

module.exports = {
    createAnswerValidator,
    updateAnswerValidator,
    answerIdValidator
};