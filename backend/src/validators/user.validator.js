const { body, param, query } = require("express-validator");

// ---------------- UPDATE PROFILE VALIDATOR ----------------

const updateProfileValidator = [
    body("name")
        .optional()
        .isString()
        .bail()
        .trim()
        .notEmpty()
        .withMessage("Name cannot be empty")
        .isLength({ max: 100 })
        .withMessage("Name cannot exceed 100 characters"),

    body("username")
        .optional()
        .isString()
        .bail()
        .trim()
        .toLowerCase()
        .isLength({ min: 3, max: 30 })
        .withMessage("Username must contain 3 to 30 characters")
        .matches(/^[a-z0-9_]+$/)
        .withMessage("Invalid username format"),

    body("department")
        .optional()
        .isString()
        .bail()
        .trim()
        .notEmpty()
        .withMessage("Department cannot be empty")
        .isLength({ max: 100 }),

    body("graduationYear")
        .optional()
        .isInt({
            min: new Date().getFullYear() - 5,
            max: new Date().getFullYear() + 6
        })
        .withMessage("Invalid graduation year")
        .toInt(),

    body("bio")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 500 })
        .withMessage("Bio cannot exceed 500 characters"),

    body("skills")
        .optional()
        .isArray({ max: 30 })
        .withMessage("Skills must be an array with at most 30 items"),

    body("skills.*")
        .isString()
        .bail()
        .trim()
        .isLength({ min: 1, max: 50 })
        .withMessage("Each skill must contain 1 to 50 characters"),

    body("placementStatus")
        .optional()
        .isIn(["not_placed", "internship", "placed"])
        .withMessage("Invalid placement status"),

    body("company")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 100 }),

    body("jobRole")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 100 }),

    body("linkedin")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 300 })
        .custom((value) => {
            if (value === "") {
                return true;
            }

            const url = new URL(value);

            if (
                url.protocol !== "https:" ||
                !["linkedin.com", "www.linkedin.com"].includes(url.hostname) ||
                url.username ||
                url.password
            ) {
                throw new Error("Enter a valid LinkedIn URL");
            }

            return true;
        }),

    body("github")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 300 })
        .custom((value) => {
            if (value === "") {
                return true;
            }

            const url = new URL(value);

            if (
                url.protocol !== "https:" ||
                url.hostname !== "github.com" ||
                url.username ||
                url.password
            ) {
                throw new Error("Enter a valid GitHub URL");
            }

            return true;
        })
];

// ---------------- USER ID VALIDATOR ----------------

const userIdValidator = [
    param("id")
        .isMongoId()
        .withMessage("Invalid user ID")
];

// ---------------- SEARCH USERS VALIDATOR ----------------

const searchUsersValidator = [
    query("search")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 100 }),

    query("department")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 100 }),

    query("graduationYear")
        .optional()
        .isInt({ min: 2000, max: 2100 })
        .withMessage("Invalid graduation year")
        .toInt(),

    query("company")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 100 }),

    query("skill")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 50 }),

    query("placementStatus")
        .optional()
        .isIn(["not_placed", "internship", "placed"])
        .withMessage("Invalid placement status"),

    query("relation")
        .optional()
        .isIn(["senior", "junior", "batchmate"])
        .withMessage("Invalid student relation"),

    query("page")
        .optional()
        .isInt({ min: 1, max: 1000 })
        .withMessage("Invalid page number")
        .toInt(),

    query("limit")
        .optional()
        .isInt({ min: 1, max: 50 })
        .withMessage("Limit must be between 1 and 50")
        .toInt()
];

// ---------------- PRIVACY SETTINGS VALIDATOR ----------------

const privacyValidator = [
    body("allowMessageRequests")
        .custom((value) => {
            if (typeof value !== "boolean") {
                throw new Error(
                    "allowMessageRequests must be a boolean"
                );
            }

            return true;
        })
];

module.exports = {
    updateProfileValidator,
    userIdValidator,
    searchUsersValidator,
    privacyValidator
};