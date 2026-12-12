const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema(
    {
        experience: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Experience",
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
            maxlength: 2000
        },

        parentComment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Comment",
            default: null
        },

        isEdited: {
            type: Boolean,
            default: false
        },

        isDeleted: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

// ---------------- INDEXES ----------------

commentSchema.index({
    experience: 1,
    parentComment: 1,
    createdAt: -1
});

commentSchema.index({ author: 1 });
commentSchema.index({ parentComment: 1 });

const commentModel = mongoose.model(
    "Comment",
    commentSchema
);

module.exports = commentModel;