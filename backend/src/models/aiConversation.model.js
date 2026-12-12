const mongoose = require("mongoose");

const aiConversationSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        title: {
            type: String,
            trim: true,
            maxlength: 100,
            default: "New Chat"
        },
        messageCount: {
            type: Number,
            default: 0,
            min: 0
        },
        lastMessage: {
            type: String,
            default: "",
            maxlength: 200
        },
        lastMessageAt: {
            type: Date,
            default: Date.now
        },
        generationId: {
            type: String,
            default: null,
            select: false
        },
        generationExpiresAt: {
            type: Date,
            default: null,
            select: false
        }
    },
    {
        timestamps: true
    }
);

aiConversationSchema.index({
    user: 1,
    lastMessageAt: -1,
    _id: -1
});

const aiConversationModel = mongoose.model(
    "AIConversation",
    aiConversationSchema
);

module.exports = aiConversationModel;