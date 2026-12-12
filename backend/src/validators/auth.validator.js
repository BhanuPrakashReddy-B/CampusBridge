const { body } = require("express-validator");

// ---------------- REGISTER VALIDATOR ----------------

const registerValidator = [
    body("name")
        .isString()
        .bail()
        .trim()
        .notEmpty()
        .withMessage("Name is required")
        .isLength({ max: 100 })
        .withMessage("Name cannot exceed 100 characters"),

    body("username")
        .isString()
        .bail()
        .trim()
        .toLowerCase()
        .isLength({ min: 3, max: 30 })
        .withMessage("Username must contain 3 to 30 characters")
        .matches(/^[a-z0-9_]+$/)
        .withMessage("Invalid username format"),

    body("email")
        .isString()
        .bail()
        .trim()
        .toLowerCase()
        .isEmail()
        .withMessage("Enter a valid email address"),

    body("password")
        .isString()
        .bail()
        .isLength({ min: 8 })
        .withMessage("Password must contain at least 8 characters")
        .custom((password) => {
            if (Buffer.byteLength(password, "utf8") > 72) {
                throw new Error("Password cannot exceed 72 bytes");
            }

            return true;
        }),

    body("department")
        .isString()
        .bail()
        .trim()
        .notEmpty()
        .withMessage("Department is required")
        .isLength({ max: 100 })
        .withMessage("Department cannot exceed 100 characters"),

    body("graduationYear")
        .isInt({
            min: new Date().getFullYear() - 5,
            max: new Date().getFullYear() + 6
        })
        .withMessage("Enter a valid graduation year")
        .toInt()
];

// ---------------- LOGIN VALIDATOR ----------------

const loginValidator = [
    body("identifier")
        .isString()
        .withMessage("Username or email must be a string")
        .bail()
        .trim()
        .toLowerCase()
        .notEmpty()
        .withMessage("Username or email is required")
        .isLength({ max: 254 })
        .withMessage("Invalid username or email"),

    body("password")
        .isString()
        .withMessage("Password must be a string")
        .bail()
        .notEmpty()
        .withMessage("Password is required")
        .custom((password) => {
            if (Buffer.byteLength(password, "utf8") > 72) {
                throw new Error("Invalid password");
            }

            return true;
        })
];

// ---------------- CHANGE PASSWORD VALIDATOR ----------------

const changePasswordValidator = [
    body("currentPassword")
        .isString()
        .withMessage("Current password must be a string")
        .bail()
        .notEmpty()
        .withMessage("Current password is required")
        .custom((password) => {
            if (Buffer.byteLength(password, "utf8") > 72) {
                throw new Error("Invalid current password");
            }

            return true;
        }),

    body("newPassword")
        .isString()
        .withMessage("New password must be a string")
        .bail()
        .isLength({ min: 8 })
        .withMessage("New password must contain at least 8 characters")
        .custom((password, { req }) => {
            if (Buffer.byteLength(password, "utf8") > 72) {
                throw new Error("Password cannot exceed 72 bytes");
            }

            if (password === req.body.currentPassword) {
                throw new Error(
                    "New password must be different from current password"
                );
            }

            return true;
        })
];

module.exports = {
    registerValidator,
    loginValidator,
    changePasswordValidator
};