const { body } = require("express-validator");

const {
    MAX_JOB_DESCRIPTION_LENGTH
} = require("../config/ai.config");


// ---------------- RESUME ANALYSIS VALIDATOR ----------------

const analyzeResumeValidator = [

    body("job_description")

        .isString()

        .withMessage(
            "Job description must be a string"
        )

        .bail()

        .trim()

        .notEmpty()

        .withMessage(
            "Job description is required"
        )

        .bail()

        .isLength({
            max: MAX_JOB_DESCRIPTION_LENGTH
        })

        .withMessage(
            `Job description cannot exceed ${MAX_JOB_DESCRIPTION_LENGTH} characters`
        ),

    body("use_ai")

        .optional()

        .isIn(["true", "false"])

        .withMessage(
            "use_ai must be true or false"
        )

        .toBoolean()
];


module.exports = {

    analyzeResumeValidator
};