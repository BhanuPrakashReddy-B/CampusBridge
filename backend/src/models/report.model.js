const mongoose = require("mongoose");

const reportSchema = new mongoose.Schema(
    {
        reporter: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        targetType: {
            type: String,
            enum: [
                "Experience",
                "Question",
                "Answer",
                "Comment",
                "User"
            ],
            required: true
        },

        targetId: {
            type: mongoose.Schema.Types.ObjectId,
            refPath: "targetType",
            required: true
        },

        reportedUser: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        reason: {
            type: String,
            enum: [
                "spam",
                "harassment",
                "inappropriate_content",
                "false_information",
                "privacy_violation",
                "impersonation",
                "other"
            ],
            required: true
        },

        description: {
            type: String,
            trim: true,
            maxlength: 2000,
            default: ""
        },

        status: {
            type: String,
            enum: [
                "pending",
                "resolved",
                "dismissed"
            ],
            default: "pending"
        },

        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        adminNote: {
            type: String,
            trim: true,
            maxlength: 2000,
            default: ""
        },

        reviewedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// ---------------- INDEXES ----------------

reportSchema.index(
    {
        reporter: 1,
        targetType: 1,
        targetId: 1
    },
    {
        unique: true,

        partialFilterExpression: {
            status: "pending"
        }
    }
);

reportSchema.index({
    status: 1,
    createdAt: -1
});

reportSchema.index({
    reporter: 1,
    createdAt: -1
});

reportSchema.index({
    targetType: 1,
    targetId: 1,
    status: 1
});

reportSchema.index({
    reportedUser: 1,
    createdAt: -1
});

const reportModel = mongoose.model(
    "Report",
    reportSchema
);

module.exports = reportModel;