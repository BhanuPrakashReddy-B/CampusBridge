const mongoose = require("mongoose");

const knowledgeSourceSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 300
        },
        sourceType: {
            type: String,
            enum: ["university_pdf", "university_website"],
            required: true
        },
        filename: {
            type: String,
            default: null
        },
        storedFilename: {
            type: String,
            default: null,
            select: false
        },
        url: {
            type: String,
            default: null
        },
        contentHash: {
            type: String,
            default: null
        },
        fileSize: {
            type: Number,
            default: 0
        },
        pageCount: {
            type: Number,
            default: 0
        },
        characterCount: {
            type: Number,
            default: 0
        },
        chunkCount: {
            type: Number,
            default: 0
        },
        status: {
            type: String,
            enum: [
                "pending",
                "indexing",
                "indexed",
                "failed",
                "deleting",
                "deletion_failed"
            ],
            default: "pending"
        },
        errorMessage: {
            type: String,
            default: null
        },
        uploadedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        lastIndexedAt: {
            type: Date,
            default: null
        },
        indexingAttempts: {
            type: Number,
            default: 0
        }
    },
    {
        timestamps: true
    }
);

knowledgeSourceSchema.index({ sourceType: 1, status: 1 });
knowledgeSourceSchema.index({ createdAt: -1 });

knowledgeSourceSchema.index(
    { contentHash: 1 },
    {
        unique: true,
        partialFilterExpression: {
            sourceType: "university_pdf",
            contentHash: { $type: "string" }
        }
    }
);

knowledgeSourceSchema.index(
    { url: 1 },
    {
        unique: true,
        partialFilterExpression: {
            sourceType: "university_website",
            url: { $type: "string" }
        }
    }
);

const knowledgeSourceModel = mongoose.model(
    "KnowledgeSource",
    knowledgeSourceSchema
);

module.exports = knowledgeSourceModel;