const express = require("express");

const rateLimit = require("express-rate-limit");

const {
    sendMessageRequest,
    getIncomingRequests,
    getOutgoingRequests,
    acceptMessageRequest,
    rejectMessageRequest,
    cancelMessageRequest,
    getConnectionStatus,
    getRequestCounts
} = require("../controllers/messageRequest.controller");

const {
    sendRequestValidator,
    requestIdValidator,
    userIdValidator,
    requestListValidator
} = require("../validators/messageRequest.validator");

const {
    isLoggedIn
} = require("../middleware/auth.middleware");

const validate =
    require("../middleware/validate.middleware");

const emitSocketEvent =
    require("../middleware/socketEvents.middleware");

const router = express.Router();

// ---------------- REQUEST RATE LIMITER ----------------

const requestLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,

    limit: 20,

    standardHeaders: true,
    legacyHeaders: false,

    message: {
        success: false,
        message: "Too many message requests. Please try again later"
    }
});

// ---------------- SEND REQUEST ----------------

router.post(
    "/",
    isLoggedIn,
    requestLimiter,
    sendRequestValidator,
    validate,
    emitSocketEvent("request:new"),
    sendMessageRequest
);

// ---------------- INCOMING REQUESTS ----------------

router.get(
    "/incoming",
    isLoggedIn,
    requestListValidator,
    validate,
    getIncomingRequests
);

// ---------------- OUTGOING REQUESTS ----------------

router.get(
    "/outgoing",
    isLoggedIn,
    requestListValidator,
    validate,
    getOutgoingRequests
);

// ---------------- REQUEST COUNTS ----------------

router.get(
    "/counts",
    isLoggedIn,
    getRequestCounts
);

// ---------------- CONNECTION STATUS ----------------

router.get(
    "/status/:userId",
    isLoggedIn,
    userIdValidator,
    validate,
    getConnectionStatus
);

// ---------------- ACCEPT REQUEST ----------------

router.patch(
    "/:id/accept",
    isLoggedIn,
    requestIdValidator,
    validate,
    emitSocketEvent("request:accepted"),
    acceptMessageRequest
);

// ---------------- REJECT REQUEST ----------------

router.patch(
    "/:id/reject",
    isLoggedIn,
    requestIdValidator,
    validate,
    emitSocketEvent("request:rejected"),
    rejectMessageRequest
);

// ---------------- CANCEL REQUEST ----------------

router.patch(
    "/:id/cancel",
    isLoggedIn,
    requestIdValidator,
    validate,
    emitSocketEvent("request:cancelled"),
    cancelMessageRequest
);

module.exports = router;