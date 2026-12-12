const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        // Basic information

        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        username: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true,
            minlength: 3,
            maxlength: 30,
            match: /^[a-z0-9_]+$/
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            required: true,
            select: false
        },

        role: {
            type: String,
            enum: ["student", "admin"],
            default: "student"
        },

        // Academic information

        department: {
            type: String,
            required: true,
            trim: true
        },

        graduationYear: {
            type: Number,
            required: true,
            validate: Number.isInteger
        },

        // Profile information

        avatar: {
            type: String,
            default: ""
        },

        avatarPublicId: {
            type: String,
            default: "",
            select: false
        },

        bio: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        },

        skills: {
            type: [String],
            default: []
        },

        // Placement information

        placementStatus: {
            type: String,
            enum: [
                "not_placed",
                "internship",
                "placed"
            ],
            default: "not_placed"
        },

        company: {
            type: String,
            trim: true,
            default: ""
        },

        jobRole: {
            type: String,
            trim: true,
            default: ""
        },

        // Social links

        linkedin: {
            type: String,
            trim: true,
            default: ""
        },

        github: {
            type: String,
            trim: true,
            default: ""
        },

        // Authentication and account status

        isVerified: {
            type: Boolean,
            default: false
        },

        refreshToken: {
            type: String,
            default: null,
            select: false
        },

        isActive: {
            type: Boolean,
            default: true
        },

        // Privacy settings

        allowMessageRequests: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

userSchema.index({ graduationYear: 1, department: 1 });
userSchema.index({ company: 1 });
userSchema.index({ placementStatus: 1 });

const userModel = mongoose.model("User", userSchema);

module.exports = userModel;