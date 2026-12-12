const userModel =
    require("../models/user.model");

const experienceModel =
    require("../models/experience.model");

const questionModel =
    require("../models/question.model");

const answerModel =
    require("../models/answer.model");

const commentModel =
    require("../models/comment.model");

// ---------------- TARGET CONFIGURATION ----------------

const TARGETS = {
    Experience: {
        model: experienceModel,

        fields:
            "author title company jobRole description " +
            "createdAt updatedAt",

        filter: {}
    },

    Question: {
        model: questionModel,

        fields:
            "author title description category tags " +
            "acceptedAnswer createdAt updatedAt",

        filter: {}
    },

    Answer: {
        model: answerModel,

        fields:
            "author question content createdAt updatedAt",

        filter: {}
    },

    Comment: {
        model: commentModel,

        fields:
            "author experience content parentComment " +
            "isDeleted createdAt updatedAt",

        filter: {
            isDeleted: false
        }
    },

    User: {
        model: userModel,

        fields:
            "name username avatar department graduationYear " +
            "bio role isActive isVerified createdAt",

        filter: {
            role: "student"
        }
    }
};

// ---------------- GET REPORT TARGET ----------------

const getReportTarget = async (
    targetType,
    targetId
) => {
    const config = TARGETS[targetType];

    if (!config) {
        return null;
    }

    const target = await config.model.findOne({
        _id: targetId,
        ...config.filter
    })
    .select(config.fields)
    .lean();

    if (!target) {
        return null;
    }

    // Ensure the parent content still exists

    if (targetType === "Answer") {
        const questionExists =
            await questionModel.exists({
                _id: target.question
            });

        if (!questionExists) {
            return null;
        }
    }

    if (targetType === "Comment") {
        const experienceExists =
            await experienceModel.exists({
                _id: target.experience
            });

        if (!experienceExists) {
            return null;
        }
    }

    return target;
};

// ---------------- GET TARGET OWNER ----------------

const getTargetOwner = (
    targetType,
    target
) => {
    if (targetType === "User") {
        return target._id;
    }

    return target.author;
};

module.exports = {
    getReportTarget,
    getTargetOwner
};