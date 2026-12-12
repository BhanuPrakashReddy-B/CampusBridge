const express = require("express");
const rateLimit = require("express-rate-limit");

const {
    registerUser,
    loginUser,
    getCurrentUser,
    refreshAccessToken,
    logoutUser,
    changePassword
} = require("../controllers/auth.controller");

const {
    registerValidator,
    loginValidator,
    changePasswordValidator
} = require("../validators/auth.validator");

const {
    isLoggedIn
} = require("../middleware/auth.middleware");

const validate = require("../middleware/validate.middleware");

const router = express.Router();

// ---------------- AUTH RATE LIMITER ----------------

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many authentication requests. Try again later"
    }
});

// ---------------- REFRESH RATE LIMITER ----------------

const refreshLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many refresh requests. Try again later"
    }
});

// ---------------- AUTH ROUTES ----------------

router.post(
    "/register",
    authLimiter,
    registerValidator,
    validate,
    registerUser
);

router.post(
    "/login",
    authLimiter,
    loginValidator,
    validate,
    loginUser
);

router.get(
    "/me",
    isLoggedIn,
    getCurrentUser
);

router.post(
    "/refresh",
    refreshLimiter,
    refreshAccessToken
);

router.post(
    "/logout",
    logoutUser
);

router.patch(
    "/change-password",
    isLoggedIn,
    authLimiter,
    changePasswordValidator,
    validate,
    changePassword
);

module.exports = router;