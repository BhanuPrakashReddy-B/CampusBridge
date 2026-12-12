const express = require("express");

const rateLimit =
    require("express-rate-limit");

const {
    createReport,
    getMyReports,
    getMyReportDetails
} = require("../controllers/report.controller");

const {
    createReportValidator,
    reportIdValidator,
    reportListValidator
} = require("../validators/report.validator");

const {
    isLoggedIn
} = require("../middleware/auth.middleware");

const validate =
    require("../middleware/validate.middleware");

const router = express.Router();

// ---------------- REPORT RATE LIMITER ----------------

const reportLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,

    limit: 10,

    standardHeaders: true,
    legacyHeaders: false,

    keyGenerator: (req) => {
        return req.user._id.toString();
    },

    message: {
        success: false,
        message: "Too many reports submitted. Please try again later"
    }
});

// ---------------- AUTHENTICATION ----------------

router.use(isLoggedIn);

// ---------------- CREATE REPORT ----------------

router.post(
    "/",
    reportLimiter,
    createReportValidator,
    validate,
    createReport
);

// ---------------- GET MY REPORTS ----------------

router.get(
    "/my",
    reportListValidator,
    validate,
    getMyReports
);

// ---------------- GET MY REPORT DETAILS ----------------

router.get(
    "/:id",
    reportIdValidator,
    validate,
    getMyReportDetails
);

module.exports = router;