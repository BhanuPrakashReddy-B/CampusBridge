const mongoose = require("mongoose");

const messageRequestSchema = new mongoose.Schema(
    {
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        receiver: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        pairKey: {
            type: String,
            required: true,
            unique: true
        },

        message: {
            type: String,
            required: true,
            trim: true,
            minlength: 5,
            maxlength: 500
        },

        status: {
            type: String,
            enum: [
                "pending",
                "accepted",
                "rejected",
                "cancelled"
            ],
            default: "pending"
        },

        respondedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// ---------------- INDEXES ----------------

messageRequestSchema.index({
    receiver: 1,
    status: 1,
    createdAt: -1
});

messageRequestSchema.index({
    sender: 1,
    status: 1,
    createdAt: -1
});

const messageRequestModel = mongoose.model(
    "MessageRequest",
    messageRequestSchema
);

module.exports = messageRequestModel;