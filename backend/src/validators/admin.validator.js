const {
    body,
    param,
    query
} = require("express-validator");

// ---------------- USER ID VALIDATOR ----------------

const adminUserIdValidator = [
    param("id")
        .isMongoId()
        .withMessage("Invalid user ID")
];

// ---------------- USER LIST VALIDATOR ----------------

const adminUserListValidator = [
    query("search")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({
            max: 100
        })
        .withMessage("Search cannot exceed 100 characters"),

    query("department")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({
            min: 1,
            max: 100
        })
        .withMessage("Invalid department"),

    query("graduationYear")
        .optional()
        .isInt({
            min: 2000,
            max: 2100
        })
        .withMessage("Invalid graduation year")
        .toInt(),

    query("status")
        .optional()
        .isIn([
            "active",
            "inactive"
        ])
        .withMessage("Invalid account status"),

    query("verification")
        .optional()
        .isIn([
            "verified",
            "unverified"
        ])
        .withMessage("Invalid verification status"),

    query("placementStatus")
        .optional()
        .isIn([
            "not_placed",
            "internship",
            "placed"
        ])
        .withMessage("Invalid placement status"),

    query("sort")
        .optional()
        .isIn([
            "latest",
            "oldest",
            "name"
        ])
        .withMessage("Invalid sorting option"),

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
        .withMessage("Limit must be between 1 and 50")
        .toInt()
];

// ---------------- ACCOUNT STATUS VALIDATOR ----------------

const updateAccountStatusValidator = [
    body("isActive")
        .custom(value => {
            return typeof value === "boolean";
        })
        .withMessage("isActive must be a boolean")
];

// ---------------- VERIFICATION VALIDATOR ----------------

const updateVerificationValidator = [
    body("isVerified")
        .custom(value => {
            return typeof value === "boolean";
        })
        .withMessage("isVerified must be a boolean")
];

module.exports = {
    adminUserIdValidator,
    adminUserListValidator,
    updateAccountStatusValidator,
    updateVerificationValidator
};