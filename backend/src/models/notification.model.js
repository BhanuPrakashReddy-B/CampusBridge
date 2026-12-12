const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        recipient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        type: {
            type: String,
            enum: [
                "experience_like",
                "experience_comment",
                "comment_reply",
                "question_answer",
                "answer_accepted",
                "message_request",
                "request_accepted"
            ],
            required: true
        },

        message: {
            type: String,
            required: true,
            trim: true,
            maxlength: 500
        },

        referenceId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true
        },

        referenceType: {
            type: String,
            enum: [
                "Experience",
                "Question",
                "MessageRequest",
                "Conversation"
            ],
            required: true
        },

        deduplicationKey: {
            type: String,
            required: true,
            unique: true,
            select: false
        },

        isRead: {
            type: Boolean,
            default: false
        },

        readAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// ---------------- INDEXES ----------------

notificationSchema.index({
    recipient: 1,
    createdAt: -1,
    _id: -1
});

notificationSchema.index({
    recipient: 1,
    isRead: 1,
    createdAt: -1
});

const notificationModel = mongoose.model(
    "Notification",
    notificationSchema
);

module.exports = notificationModel;