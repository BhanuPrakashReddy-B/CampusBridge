const mongoose = require("mongoose");
const voteSchema = require("./vote.schema");

const questionSchema = new mongoose.Schema(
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
            minlength: 10,
            maxlength: 200
        },

        description: {
            type: String,
            required: true,
            trim: true,
            minlength: 20,
            maxlength: 10000
        },

        category: {
            type: String,
            enum: [
                "placements",
                "internships",
                "dsa",
                "development",
                "ai_ml",
                "academics",
                "career_guidance",
                "others"
            ],
            required: true
        },

        tags: {
            type: [String],
            default: []
        },

        views: {
            type: Number,
            default: 0,
            min: 0
        },

        votes: {
            type: [voteSchema],
            default: []
        },

        voteScore: {
            type: Number,
            default: 0
        },

        acceptedAnswer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Answer",
            default: null
        },

        isEdited: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

// ---------------- INDEXES ----------------

questionSchema.index({
    author: 1,
    createdAt: -1
});

questionSchema.index({
    category: 1,
    createdAt: -1
});

questionSchema.index({
    tags: 1,
    createdAt: -1
});

questionSchema.index({
    createdAt: -1
});

questionSchema.index({
    voteScore: -1,
    createdAt: -1
});

questionSchema.index({
    acceptedAnswer: 1,
    createdAt: -1
});

const questionModel = mongoose.model(
    "Question",
    questionSchema
);

module.exports = questionModel;