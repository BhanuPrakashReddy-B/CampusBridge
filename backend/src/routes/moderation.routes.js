const express = require("express");

const {
    getModerationStats,
    getAllReports,
    getReportDetails,
    reviewReport
} = require("../controllers/moderation.controller");

const {
    reportIdValidator,
    reportListValidator,
    reviewReportValidator
} = require("../validators/report.validator");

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

// ---------------- MODERATION STATISTICS ----------------

router.get(
    "/stats",
    getModerationStats
);

// ---------------- GET ALL REPORTS ----------------

router.get(
    "/",
    reportListValidator,
    validate,
    getAllReports
);

// ---------------- GET REPORT DETAILS ----------------

router.get(
    "/:id",
    reportIdValidator,
    validate,
    getReportDetails
);

// ---------------- REVIEW REPORT ----------------

router.patch(
    "/:id/review",
    reportIdValidator,
    reviewReportValidator,
    validate,
    reviewReport
);

module.exports = router;