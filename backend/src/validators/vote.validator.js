const { body } = require("express-validator");

// ---------------- VOTE VALIDATOR ----------------

const voteValidator = [
    body("value")
        .custom((value) => {
            if (![1, -1, 0].includes(value)) {
                throw new Error(
                    "Vote value must be 1, -1 or 0"
                );
            }

            return true;
        })
];

module.exports = {
    voteValidator
};