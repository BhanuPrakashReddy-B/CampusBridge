const express = require("express");
const rateLimit = require("express-rate-limit");

const {
    getChatbotStatus,
    createConversation,
    getConversations,
    getConversation,
    renameConversation,
    getMessages,
    sendMessage,
    deleteConversation
} = require("../controllers/chatbot.controller");

const {
    conversationIdValidator,
    createConversationValidator,
    renameConversationValidator,
    sendMessageValidator,
    conversationPaginationValidator,
    messagePaginationValidator
} = require("../validators/chatbot.validator");

const { isLoggedIn } = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");

const router = express.Router();

// ---------------- AUTHENTICATION ----------------

router.use(isLoggedIn);

// ---------------- CHATBOT RATE LIMITER ----------------

const chatbotLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,

    keyGenerator: (req) => req.user._id.toString(),

    message: {
        success: false,
        message: "Chatbot request limit reached. Try again later."
    }
});

// ---------------- CONVERSATION CREATION LIMITER ----------------

const conversationLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,

    keyGenerator: (req) => req.user._id.toString(),

    message: {
        success: false,
        message: "Conversation creation limit reached"
    }
});

// ---------------- CHATBOT STATUS ----------------

router.get(
    "/status",
    getChatbotStatus
);

// ---------------- CREATE CONVERSATION ----------------

router.post(
    "/conversations",
    createConversationValidator,
    validate,
    conversationLimiter,
    createConversation
);

// ---------------- GET CONVERSATIONS ----------------

router.get(
    "/conversations",
    conversationPaginationValidator,
    validate,
    getConversations
);

// ---------------- GET CONVERSATION MESSAGES ----------------

router.get(
    "/conversations/:id/messages",
    messagePaginationValidator,
    validate,
    getMessages
);

// ---------------- SEND MESSAGE ----------------

router.post(
    "/conversations/:id/messages",
    sendMessageValidator,
    validate,
    chatbotLimiter,
    sendMessage
);

// ---------------- GET SINGLE CONVERSATION ----------------

router.get(
    "/conversations/:id",
    conversationIdValidator,
    validate,
    getConversation
);

// ---------------- RENAME CONVERSATION ----------------

router.patch(
    "/conversations/:id",
    renameConversationValidator,
    validate,
    renameConversation
);

// ---------------- DELETE CONVERSATION ----------------

router.delete(
    "/conversations/:id",
    conversationIdValidator,
    validate,
    deleteConversation
);

module.exports = router;