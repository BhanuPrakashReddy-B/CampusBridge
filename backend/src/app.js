const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");

const healthRoutes = require("./routes/health.routes");
const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const experienceRoutes = require("./routes/experience.routes");
const questionRoutes = require("./routes/question.routes");
const messageRequestRoutes = require("./routes/messageRequest.routes");
const conversationRoutes = require("./routes/conversation.routes");
const notificationRoutes = require("./routes/notification.routes");
const adminRoutes = require("./routes/admin.routes");
const reportRoutes = require("./routes/report.routes");
const moderationRoutes = require("./routes/moderation.routes");
const resumeRoutes = require("./routes/resume.routes");
const chatbotRoutes = require("./routes/chatbot.routes");
const knowledgeRoutes = require("./routes/knowledge.routes");

const notificationMiddleware = require(
    "./middleware/notification.middleware"
);

const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");
const knowledgeGate = require("./middleware/knowledgeGate.middleware");

const app = express();

// ---------------- PROXY CONFIGURATION ----------------

if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}

// ---------------- SECURITY MIDDLEWARE ----------------

app.use(helmet());

app.use(
    cors({
        origin: process.env.CLIENT_URL,
        credentials: true
    })
);

// ---------------- BODY PARSERS ----------------

app.use(express.json({ limit: "1mb" }));

app.use(
    express.urlencoded({
        extended: true,
        limit: "1mb"
    })
);

app.use(cookieParser());

// ---------------- GLOBAL RATE LIMITER ----------------

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,

    message: {
        success: false,
        message: "Too many requests. Please try again later."
    }
});

app.use("/api", apiLimiter);

// ---------------- NOTIFICATION MIDDLEWARE ----------------

app.use(notificationMiddleware);
app.use("/api", knowledgeGate);

// ---------------- API ROUTES ----------------

app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/experiences", experienceRoutes);
app.use("/api/questions", questionRoutes);
app.use("/api/message-requests", messageRequestRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/admin/reports", moderationRoutes);
app.use("/api/admin/knowledge", knowledgeRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/resume", resumeRoutes);
app.use("/api/chatbot", chatbotRoutes);

// ---------------- ERROR HANDLING ----------------

app.use(notFound);
app.use(errorHandler);

module.exports = app;