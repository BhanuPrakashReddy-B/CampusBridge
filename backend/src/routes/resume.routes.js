const express = require("express");

const rateLimit = require("express-rate-limit");

const {
    isLoggedIn
} = require("../middleware/auth.middleware");

const validate = require(
    "../middleware/validate.middleware"
);

const uploadResume = require(
    "../middleware/resumeUpload.middleware"
);

const {
    analyzeResumeValidator
} = require("../validators/resume.validator");

const {
    analyzeResume,
    getAIServiceStatus
} = require("../controllers/resume.controller");


const router = express.Router();


// ---------------- RESUME RATE LIMITER ----------------

const resumeLimiter = rateLimit({

    windowMs: 60 * 60 * 1000,

    max: 10,

    standardHeaders: true,

    legacyHeaders: false,

    keyGenerator: (req) => {

        return req.user._id.toString();
    },

    message: {

        success: false,

        message:
            "Resume analysis limit reached. Please try again later"
    }
});


// ---------------- AI SERVICE STATUS ----------------

router.get(

    "/status",

    isLoggedIn,

    getAIServiceStatus
);


// ---------------- ANALYZE RESUME ----------------

router.post(

    "/analyze",

    isLoggedIn,

    resumeLimiter,

    uploadResume,

    analyzeResumeValidator,

    validate,

    analyzeResume
);


module.exports = router;