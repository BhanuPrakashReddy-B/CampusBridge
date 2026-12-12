const mongoose = require("mongoose");

// ---------------- INTERVIEW ROUND SCHEMA ----------------

const roundSchema = new mongoose.Schema({
    roundName: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },

    description: {
        type: String,
        required: true,
        trim: true,
        maxlength: 3000
    },

    questions: {
        type: [String],
        default: []
    },

    duration: {
        type: String,
        trim: true,
        default: "",
        maxlength: 100
    }
});

// ---------------- ATTACHMENT SCHEMA ----------------

const attachmentSchema = new mongoose.Schema({
    url: {
        type: String,
        required: true
    },

    publicId: {
        type: String,
        required: true
    },

    originalName: {
        type: String,
        required: true
    },

    format: {
        type: String,
        required: true
    },

    size: {
        type: Number,
        required: true
    },

    uploadedAt: {
        type: Date,
        default: Date.now
    }
});

// ---------------- EXPERIENCE SCHEMA ----------------

const experienceSchema = new mongoose.Schema(
    {
        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 200
        },

        company: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        jobRole: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        opportunityType: {
            type: String,
            enum: ["internship", "full_time"],
            required: true
        },

        interviewType: {
            type: String,
            enum: ["on_campus", "off_campus", "referral"],
            required: true
        },

        interviewDate: {
            type: Date,
            required: true
        },

        difficulty: {
            type: String,
            enum: ["easy", "medium", "hard"],
            required: true
        },

        result: {
            type: String,
            enum: ["selected", "rejected", "pending"],
            required: true
        },

        description: {
            type: String,
            required: true,
            trim: true,
            maxlength: 10000
        },

        rounds: {
            type: [roundSchema],
            default: []
        },

        preparationTips: {
            type: String,
            trim: true,
            maxlength: 5000,
            default: ""
        },

        tags: {
            type: [String],
            default: []
        },

        attachments: {
            type: [attachmentSchema],
            default: [],

            validate: {
                validator: function (attachments) {
                    return attachments.length <= 5;
                },

                message: "Maximum 5 attachments are allowed"
            }
        },

        views: {
            type: Number,
            default: 0,
            min: 0
        },

        likes: {
            type: [
                {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "User"
                }
            ],
            default: []
        },

        bookmarks: {
            type: [
                {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "User"
                }
            ],
            default: []
        }
    },
    {
        timestamps: true
    }
);

// ---------------- INDEXES ----------------

experienceSchema.index({ author: 1, createdAt: -1 });
experienceSchema.index({ company: 1, createdAt: -1 });
experienceSchema.index({ opportunityType: 1, createdAt: -1 });
experienceSchema.index({ createdAt: -1 });
experienceSchema.index({ bookmarks: 1, createdAt: -1 });

const experienceModel = mongoose.model(
    "Experience",
    experienceSchema
);

module.exports = experienceModel;