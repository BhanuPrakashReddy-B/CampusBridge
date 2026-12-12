const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
    {
        conversation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Conversation",
            required: true
        },

        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        content: {
            type: String,
            required: true,
            trim: true,
            maxlength: 3000
        },

        isRead: {
            type: Boolean,
            default: false
        },

        readAt: {
            type: Date,
            default: null
        },

        isDeleted: {
            type: Boolean,
            default: false
        },

        deletedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// ---------------- INDEXES ----------------

messageSchema.index({
    conversation: 1,
    createdAt: -1,
    _id: -1
});

messageSchema.index({
    conversation: 1,
    isRead: 1,
    sender: 1,
    isDeleted: 1
});

const messageModel = mongoose.model(
    "Message",
    messageSchema
);

module.exports = messageModel;