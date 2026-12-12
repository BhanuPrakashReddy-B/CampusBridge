const mongoose = require("mongoose");

const citationSchema = new mongoose.Schema(
    {
        number: {
            type: Number,
            required: true
        },
        sourceType: {
            type: String,
            enum: [
                "interview_experience",
                "community_question",
                "community_answer",
                "university_pdf",
                "university_website"
            ],
            required: true
        },
        sourceId: {
            type: String,
            required: true
        },
        sourceGroup: {
            type: String,
            enum: ["campus", "community"]
        },
        title: {
            type: String,
            required: true
        },
        filename: {
            type: String,
            default: null
        },
        page: {
            type: Number,
            default: null
        },
        url: {
            type: String,
            default: null
        },
        citationPath: {
            type: String,
            default: null
        },
        similarityScore: {
            type: Number,
            min: -1,
            max: 1
        }
    },
    {
        _id: false
    }
);

const aiMessageSchema = new mongoose.Schema(
    {
        conversation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "AIConversation",
            required: true
        },
        role: {
            type: String,
            enum: ["user", "assistant"],
            required: true
        },
        content: {
            type: String,
            required: true,
            maxlength: 20000
        },
        sequence: {
            type: Number,
            required: true,
            min: 1
        },
        intent: {
            type: String,
            enum: [
                "greeting",
                "campus",
                "placement",
                "general",
                "mixed"
            ],
            default: null
        },
        status: {
            type: String,
            enum: [
                "answered",
                "partial",
                "insufficient_context",
                "clarification_required",
                "disabled"
            ],
            default: null
        },
        grounded: {
            type: Boolean,
            default: false
        },
        model: {
            type: String,
            default: null
        },
        fallbackUsed: {
            type: Boolean,
            default: false
        },
        searchQuery: {
            type: String,
            default: null
        },
        citations: {
            type: [citationSchema],
            default: []
        },
        processingTimeMs: {
            type: Number,
            default: null
        }
    },
    {
        timestamps: true
    }
);

aiMessageSchema.index(
    {
        conversation: 1,
        sequence: 1
    },
    {
        unique: true
    }
);

const aiMessageModel = mongoose.model(
    "AIMessage",
    aiMessageSchema
);

module.exports = aiMessageModel;