const express = require("express");
const rateLimit = require("express-rate-limit");

const {
    uploadPDF,
    addWebsite,
    getSources,
    getSource,
    reindexSource,
    deleteSource,
    getKnowledgeStats,
    syncCommunityKnowledge
} = require("../controllers/knowledge.controller");

const {
    sourceIdValidator,
    uploadPDFValidator,
    addWebsiteValidator,
    sourceListValidator,
    communitySyncValidator
} = require("../validators/knowledge.validator");

const {
    isLoggedIn,
    isAdmin
} = require("../middleware/auth.middleware");

const validate = require("../middleware/validate.middleware");

const uploadKnowledgePDF = require(
    "../middleware/knowledgeUpload.middleware"
);

const router = express.Router();

// ---------------- ADMIN AUTHORIZATION ----------------

router.use(isLoggedIn, isAdmin);

// ---------------- KNOWLEDGE RATE LIMITER ----------------

const knowledgeLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,

    keyGenerator: (req) => req.user._id.toString(),

    message: {
        success: false,
        message: "Knowledge processing limit reached"
    }
});

// ---------------- UPLOAD PDF ----------------

router.post(
    "/pdf",
    knowledgeLimiter,
    uploadKnowledgePDF,
    uploadPDFValidator,
    validate,
    uploadPDF
);

// ---------------- ADD WEBSITE ----------------

router.post(
    "/website",
    knowledgeLimiter,
    addWebsiteValidator,
    validate,
    addWebsite
);

// ---------------- GET KNOWLEDGE STATISTICS ----------------

router.get(
    "/stats",
    getKnowledgeStats
);

// ---------------- COMMUNITY SYNCHRONIZATION ----------------

router.post(
    "/community/sync",
    knowledgeLimiter,
    communitySyncValidator,
    validate,
    syncCommunityKnowledge
);

// ---------------- GET KNOWLEDGE SOURCES ----------------

router.get(
    "/sources",
    sourceListValidator,
    validate,
    getSources
);

// ---------------- GET SINGLE SOURCE ----------------

router.get(
    "/sources/:id",
    sourceIdValidator,
    validate,
    getSource
);

// ---------------- REINDEX SOURCE ----------------

router.post(
    "/sources/:id/reindex",
    knowledgeLimiter,
    sourceIdValidator,
    validate,
    reindexSource
);

// ---------------- DELETE SOURCE ----------------

router.delete(
    "/sources/:id",
    sourceIdValidator,
    validate,
    deleteSource
);

module.exports = router;