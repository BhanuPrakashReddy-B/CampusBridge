const mongoose = require("mongoose");
const voteSchema = require("./vote.schema");

const answerSchema = new mongoose.Schema(
    {
        question: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Question",
            required: true
        },

        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        content: {
            type: String,
            required: true,
            trim: true,
            minlength: 10,
            maxlength: 10000
        },

        votes: {
            type: [voteSchema],
            default: []
        },

        voteScore: {
            type: Number,
            default: 0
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

answerSchema.index({
    question: 1,
    createdAt: -1
});

answerSchema.index({
    author: 1,
    createdAt: -1
});

answerSchema.index({
    question: 1,
    voteScore: -1,
    createdAt: -1
});

const answerModel = mongoose.model(
    "Answer",
    answerSchema
);

module.exports = answerModel;