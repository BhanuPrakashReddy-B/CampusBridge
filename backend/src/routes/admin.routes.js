const express = require("express");

const {
    getDashboardStats,
    getRegistrationAnalytics,
    getDepartmentStats,
    getAllUsers,
    getUserDetails,
    updateAccountStatus,
    updateVerificationStatus
} = require("../controllers/admin.controller");

const {
    adminUserIdValidator,
    adminUserListValidator,
    updateAccountStatusValidator,
    updateVerificationValidator
} = require("../validators/admin.validator");

const {
    isLoggedIn,
    isAdmin
} = require("../middleware/auth.middleware");

const validate =
    require("../middleware/validate.middleware");

const router = express.Router();

// ---------------- ADMIN AUTHORIZATION ----------------

router.use(isLoggedIn);

router.use(isAdmin);

// ---------------- DASHBOARD STATISTICS ----------------

router.get(
    "/dashboard",
    getDashboardStats
);

// ---------------- REGISTRATION ANALYTICS ----------------

router.get(
    "/analytics/registrations",
    getRegistrationAnalytics
);

// ---------------- DEPARTMENT ANALYTICS ----------------

router.get(
    "/analytics/departments",
    getDepartmentStats
);

// ---------------- GET ALL USERS ----------------

router.get(
    "/users",
    adminUserListValidator,
    validate,
    getAllUsers
);

// ---------------- GET SINGLE USER ----------------

router.get(
    "/users/:id",
    adminUserIdValidator,
    validate,
    getUserDetails
);

// ---------------- UPDATE ACCOUNT STATUS ----------------

router.patch(
    "/users/:id/status",
    adminUserIdValidator,
    updateAccountStatusValidator,
    validate,
    updateAccountStatus
);

// ---------------- UPDATE VERIFICATION ----------------

router.patch(
    "/users/:id/verify",
    adminUserIdValidator,
    updateVerificationValidator,
    validate,
    updateVerificationStatus
);

module.exports = router;