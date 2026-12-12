const express = require("express");
const rateLimit = require("express-rate-limit");

const {
    updateProfile,
    getUserProfile,
    searchUsers,
    updatePrivacySettings
} = require("../controllers/user.controller");

const {
    updateAvatar,
    removeAvatar
} = require("../controllers/avatar.controller");

const {
    updateProfileValidator,
    userIdValidator,
    searchUsersValidator,
    privacyValidator
} = require("../validators/user.validator");

const {
    isLoggedIn
} = require("../middleware/auth.middleware");

const {
    uploadAvatar
} = require("../middleware/upload.middleware");

const validate = require("../middleware/validate.middleware");

const router = express.Router();

// ---------------- UPLOAD RATE LIMITER ----------------

const uploadLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many image uploads. Try again later"
    }
});

// ---------------- USER ROUTES ----------------

router.patch(
    "/profile",
    isLoggedIn,
    updateProfileValidator,
    validate,
    updateProfile
);

router.get(
    "/search",
    isLoggedIn,
    searchUsersValidator,
    validate,
    searchUsers
);

router.patch(
    "/privacy",
    isLoggedIn,
    privacyValidator,
    validate,
    updatePrivacySettings
);

// ---------------- AVATAR ROUTES ----------------

router.patch(
    "/avatar",
    isLoggedIn,
    uploadLimiter,
    uploadAvatar,
    updateAvatar
);

router.delete(
    "/avatar",
    isLoggedIn,
    removeAvatar
);

// ---------------- USER PROFILE ----------------

router.get(
    "/:id",
    isLoggedIn,
    userIdValidator,
    validate,
    getUserProfile
);

module.exports = router;