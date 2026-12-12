const experienceModel = require("../models/experience.model");

const {
    formatExperiences
} = require("../utils/experienceResponse");

const AUTHOR_FIELDS =
    "name username avatar department graduationYear isVerified";

// ---------------- LIKE EXPERIENCE ----------------

const likeExperience = async (req, res) => {
    try {
        const { id } = req.params;

        const experience =
            await experienceModel.findByIdAndUpdate(
                id,
                {
                    $addToSet: {
                        likes: req.user._id
                    }
                },
                {
                    new: true,
                    timestamps: false
                }
            ).select("likes");

        if (!experience) {
            return res.status(404).json({
                success: false,
                message: "Interview experience not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Experience liked successfully",
            isLiked: true,
            likesCount: experience.likes.length
        });

    } catch (error) {
        console.error("Like experience error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to like experience"
        });
    }
};

// ---------------- UNLIKE EXPERIENCE ----------------

const unlikeExperience = async (req, res) => {
    try {
        const { id } = req.params;

        const experience =
            await experienceModel.findByIdAndUpdate(
                id,
                {
                    $pull: {
                        likes: req.user._id
                    }
                },
                {
                    new: true,
                    timestamps: false
                }
            ).select("likes");

        if (!experience) {
            return res.status(404).json({
                success: false,
                message: "Interview experience not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Experience unliked successfully",
            isLiked: false,
            likesCount: experience.likes.length
        });

    } catch (error) {
        console.error("Unlike experience error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to unlike experience"
        });
    }
};

// ---------------- BOOKMARK EXPERIENCE ----------------

const bookmarkExperience = async (req, res) => {
    try {
        const { id } = req.params;

        const experience =
            await experienceModel.findByIdAndUpdate(
                id,
                {
                    $addToSet: {
                        bookmarks: req.user._id
                    }
                },
                {
                    new: true,
                    timestamps: false
                }
            ).select("_id");

        if (!experience) {
            return res.status(404).json({
                success: false,
                message: "Interview experience not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Experience bookmarked successfully",
            isBookmarked: true
        });

    } catch (error) {
        console.error("Bookmark error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to bookmark experience"
        });
    }
};

// ---------------- REMOVE BOOKMARK ----------------

const removeBookmark = async (req, res) => {
    try {
        const { id } = req.params;

        const experience =
            await experienceModel.findByIdAndUpdate(
                id,
                {
                    $pull: {
                        bookmarks: req.user._id
                    }
                },
                {
                    new: true,
                    timestamps: false
                }
            ).select("_id");

        if (!experience) {
            return res.status(404).json({
                success: false,
                message: "Interview experience not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Bookmark removed successfully",
            isBookmarked: false
        });

    } catch (error) {
        console.error("Remove bookmark error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to remove bookmark"
        });
    }
};

// ---------------- GET BOOKMARKED EXPERIENCES ----------------

const getBookmarkedExperiences = async (req, res) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;

        const skip = (page - 1) * limit;

        const filter = {
            bookmarks: req.user._id
        };

        const [experiences, totalExperiences] =
            await Promise.all([
                experienceModel.find(filter)
                    .populate("author", AUTHOR_FIELDS)
                    .select("-rounds -preparationTips")
                    .sort({
                        createdAt: -1,
                        _id: -1
                    })
                    .skip(skip)
                    .limit(limit)
                    .lean(),

                experienceModel.countDocuments(filter)
            ]);

        const formattedExperiences =
            await formatExperiences(
                experiences,
                req.user._id
            );

        const results = formattedExperiences.map(
            (experience) => ({
                ...experience,

                description:
                    experience.description.length > 300
                        ? experience.description.slice(0, 300) + "..."
                        : experience.description
            })
        );

        return res.status(200).json({
            success: true,
            experiences: results,

            pagination: {
                currentPage: page,
                limit,
                totalExperiences,
                totalPages: Math.ceil(
                    totalExperiences / limit
                ),
                hasNextPage:
                    page * limit < totalExperiences,
                hasPreviousPage: page > 1
            }
        });

    } catch (error) {
        console.error(
            "Get bookmarks error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve bookmarked experiences"
        });
    }
};

module.exports = {
    likeExperience,
    unlikeExperience,
    bookmarkExperience,
    removeBookmark,
    getBookmarkedExperiences
};