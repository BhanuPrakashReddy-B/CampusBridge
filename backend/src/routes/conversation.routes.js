const express = require("express");

const rateLimit = require("express-rate-limit");

const {
    getConversations,
    getConversationById,
    getUnreadCount
} = require("../controllers/conversation.controller");

const {
    sendMessage,
    getMessages,
    markMessagesAsRead,
    deleteMessage
} = require("../controllers/message.controller");

const {
    conversationIdValidator,
    messageIdValidator,
    sendMessageValidator,
    conversationListValidator,
    messageHistoryValidator,
    markReadValidator
} = require("../validators/message.validator");

const {
    isLoggedIn
} = require("../middleware/auth.middleware");

const validate =
    require("../middleware/validate.middleware");

const emitSocketEvent =
    require("../middleware/socketEvents.middleware");

const router = express.Router();

// ---------------- MESSAGE RATE LIMITER ----------------

const messageLimiter = rateLimit({
    windowMs: 60 * 1000,

    limit: 60,

    keyGenerator: (req) => {
        return req.user._id.toString();
    },

    standardHeaders: true,
    legacyHeaders: false,

    message: {
        success: false,
        message: "You are sending messages too quickly"
    }
});

// ---------------- GET CONVERSATIONS ----------------

router.get(
    "/",
    isLoggedIn,
    conversationListValidator,
    validate,
    getConversations
);

// ---------------- TOTAL UNREAD COUNT ----------------

router.get(
    "/unread-count",
    isLoggedIn,
    getUnreadCount
);

// ---------------- SEND MESSAGE ----------------

router.post(
    "/:id/messages",
    isLoggedIn,
    messageLimiter,
    conversationIdValidator,
    sendMessageValidator,
    validate,
    emitSocketEvent("message:new"),
    sendMessage
);

// ---------------- GET MESSAGES ----------------

router.get(
    "/:id/messages",
    isLoggedIn,
    conversationIdValidator,
    messageHistoryValidator,
    validate,
    getMessages
);

// ---------------- MARK MESSAGES AS READ ----------------

router.patch(
    "/:id/read",
    isLoggedIn,
    conversationIdValidator,
    markReadValidator,
    validate,
    emitSocketEvent("message:read"),
    markMessagesAsRead
);

// ---------------- DELETE MESSAGE ----------------

router.delete(
    "/:id/messages/:messageId",
    isLoggedIn,
    conversationIdValidator,
    messageIdValidator,
    validate,
    emitSocketEvent("message:deleted"),
    deleteMessage
);

// ---------------- SINGLE CONVERSATION ----------------

router.get(
    "/:id",
    isLoggedIn,
    conversationIdValidator,
    validate,
    getConversationById
);

module.exports = router;