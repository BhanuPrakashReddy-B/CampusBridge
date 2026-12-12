const commentModel = require("../models/comment.model");

// ---------------- FORMAT SINGLE EXPERIENCE ----------------

const formatExperience = (
    experience,
    userId,
    commentCount = 0
) => {
    const data =
        typeof experience.toObject === "function"
            ? experience.toObject()
            : { ...experience };

    const likes = data.likes || [];
    const bookmarks = data.bookmarks || [];

    const attachments = (
        data.attachments || []
    ).map((attachment) => ({
        _id: attachment._id,
        url: attachment.url,
        originalName: attachment.originalName,
        format: attachment.format,
        size: attachment.size,
        uploadedAt: attachment.uploadedAt
    }));

    const isLiked = likes.some(
        (id) => id.toString() === userId.toString()
    );

    const isBookmarked = bookmarks.some(
        (id) => id.toString() === userId.toString()
    );

    const formattedExperience = {
        ...data,

        attachments,

        attachmentsCount: attachments.length,

        likesCount: likes.length,

        commentsCount: commentCount,

        isLiked,

        isBookmarked
    };

    delete formattedExperience.likes;
    delete formattedExperience.bookmarks;

    return formattedExperience;
};

// ---------------- FORMAT MULTIPLE EXPERIENCES ----------------

const formatExperiences = async (
    experiences,
    userId
) => {
    if (experiences.length === 0) {
        return [];
    }

    const experienceIds = experiences.map(
        (experience) => experience._id
    );

    const commentCounts =
        await commentModel.aggregate([
            {
                $match: {
                    experience: {
                        $in: experienceIds
                    },

                    isDeleted: false
                }
            },

            {
                $group: {
                    _id: "$experience",

                    count: {
                        $sum: 1
                    }
                }
            }
        ]);

    const countMap = new Map();

    for (const item of commentCounts) {
        countMap.set(
            item._id.toString(),
            item.count
        );
    }

    return experiences.map((experience) => {
        const count =
            countMap.get(
                experience._id.toString()
            ) || 0;

        return formatExperience(
            experience,
            userId,
            count
        );
    });
};

module.exports = {
    formatExperience,
    formatExperiences
};