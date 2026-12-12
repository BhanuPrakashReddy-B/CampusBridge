const express = require("express");
const { param } = require("express-validator");
const rateLimit = require("express-rate-limit");

const {
    createExperience,
    getAllExperiences,
    getExperienceById,
    getMyExperiences,
    updateExperience,
    deleteExperience
} = require("../controllers/experience.controller");

const {
    likeExperience,
    unlikeExperience,
    bookmarkExperience,
    removeBookmark,
    getBookmarkedExperiences
} = require("../controllers/interaction.controller");

const {
    createComment,
    getComments,
    getReplies,
    updateComment,
    deleteComment
} = require("../controllers/comment.controller");

const {
    checkUploadOwnership,
    uploadAttachments,
    deleteAttachment
} = require("../controllers/attachment.controller");

const {
    createExperienceValidator,
    updateExperienceValidator,
    experienceIdValidator,
    searchExperienceValidator,
    paginationValidator
} = require("../validators/experience.validator");

const {
    createCommentValidator,
    updateCommentValidator,
    commentIdValidator
} = require("../validators/comment.validator");

const {
    isLoggedIn
} = require("../middleware/auth.middleware");

const validate = require("../middleware/validate.middleware");

const uploadExperienceImages =
    require("../middleware/experienceUpload.middleware");

const router = express.Router();

// ---------------- UPLOAD RATE LIMITER ----------------

const uploadLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 15,
    standardHeaders: true,
    legacyHeaders: false,

    message: {
        success: false,
        message: "Too many upload requests. Please try again later"
    }
});

// ---------------- ATTACHMENT ID VALIDATOR ----------------

const attachmentIdValidator = [
    param("attachmentId")
        .isMongoId()
        .withMessage("Invalid attachment ID")
];

// ---------------- EXPERIENCE ROUTES ----------------

router.post(
    "/",
    isLoggedIn,
    createExperienceValidator,
    validate,
    createExperience
);

router.get(
    "/",
    isLoggedIn,
    searchExperienceValidator,
    validate,
    getAllExperiences
);

router.get(
    "/my",
    isLoggedIn,
    paginationValidator,
    validate,
    getMyExperiences
);

// ---------------- BOOKMARKED EXPERIENCES ----------------

router.get(
    "/bookmarks",
    isLoggedIn,
    paginationValidator,
    validate,
    getBookmarkedExperiences
);

// ---------------- LIKE ROUTES ----------------

router.put(
    "/:id/like",
    isLoggedIn,
    experienceIdValidator,
    validate,
    likeExperience
);

router.delete(
    "/:id/like",
    isLoggedIn,
    experienceIdValidator,
    validate,
    unlikeExperience
);

// ---------------- BOOKMARK ROUTES ----------------

router.put(
    "/:id/bookmark",
    isLoggedIn,
    experienceIdValidator,
    validate,
    bookmarkExperience
);

router.delete(
    "/:id/bookmark",
    isLoggedIn,
    experienceIdValidator,
    validate,
    removeBookmark
);

// ---------------- COMMENT ROUTES ----------------

router.post(
    "/:id/comments",
    isLoggedIn,
    experienceIdValidator,
    createCommentValidator,
    validate,
    createComment
);

router.get(
    "/:id/comments",
    isLoggedIn,
    experienceIdValidator,
    paginationValidator,
    validate,
    getComments
);

router.get(
    "/:id/comments/:commentId/replies",
    isLoggedIn,
    experienceIdValidator,
    commentIdValidator,
    paginationValidator,
    validate,
    getReplies
);

router.patch(
    "/:id/comments/:commentId",
    isLoggedIn,
    experienceIdValidator,
    commentIdValidator,
    updateCommentValidator,
    validate,
    updateComment
);

router.delete(
    "/:id/comments/:commentId",
    isLoggedIn,
    experienceIdValidator,
    commentIdValidator,
    validate,
    deleteComment
);

// ---------------- ATTACHMENT ROUTES ----------------

router.post(
    "/:id/attachments",
    isLoggedIn,
    uploadLimiter,
    experienceIdValidator,
    validate,
    checkUploadOwnership,
    uploadExperienceImages,
    uploadAttachments
);

router.delete(
    "/:id/attachments/:attachmentId",
    isLoggedIn,
    experienceIdValidator,
    attachmentIdValidator,
    validate,
    deleteAttachment
);

// ---------------- SINGLE EXPERIENCE ----------------

router.get(
    "/:id",
    isLoggedIn,
    experienceIdValidator,
    validate,
    getExperienceById
);

router.patch(
    "/:id",
    isLoggedIn,
    experienceIdValidator,
    updateExperienceValidator,
    validate,
    updateExperience
);

router.delete(
    "/:id",
    isLoggedIn,
    experienceIdValidator,
    validate,
    deleteExperience
);

module.exports = router;