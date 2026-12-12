const commentModel = require("../models/comment.model");
const experienceModel = require("../models/experience.model");

const AUTHOR_FIELDS =
    "name username avatar department graduationYear isVerified";

// ---------------- CREATE COMMENT OR REPLY ----------------

const createComment = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            content,
            parentComment
        } = req.body;

        const experience = await experienceModel.exists({
            _id: id
        });

        if (!experience) {
            return res.status(404).json({
                success: false,
                message: "Interview experience not found"
            });
        }

        // Validate parent comment for replies

        if (parentComment) {
            const parent = await commentModel.findOne({
                _id: parentComment,
                experience: id,
                isDeleted: false
            });

            if (!parent) {
                return res.status(404).json({
                    success: false,
                    message: "Parent comment not found"
                });
            }

            if (parent.parentComment) {
                return res.status(400).json({
                    success: false,
                    message: "Replies can only be added to main comments"
                });
            }
        }

        const comment = await commentModel.create({
            experience: id,
            author: req.user._id,
            content,
            parentComment: parentComment || null
        });

        await comment.populate(
            "author",
            AUTHOR_FIELDS
        );

        const commentsCount =
            await commentModel.countDocuments({
                experience: id,
                isDeleted: false
            });

        return res.status(201).json({
            success: true,

            message: parentComment
                ? "Reply added successfully"
                : "Comment added successfully",

            comment,
            commentsCount
        });

    } catch (error) {
        console.error(
            "Create comment error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to add comment"
        });
    }
};

// ---------------- GET EXPERIENCE COMMENTS ----------------

const getComments = async (req, res) => {
    try {
        const { id } = req.params;

        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;

        const skip = (page - 1) * limit;

        const experience = await experienceModel.exists({
            _id: id
        });

        if (!experience) {
            return res.status(404).json({
                success: false,
                message: "Interview experience not found"
            });
        }

        const filter = {
            experience: id,
            parentComment: null
        };

        const [comments, totalComments] =
            await Promise.all([
                commentModel.find(filter)
                    .populate("author", AUTHOR_FIELDS)
                    .sort({
                        createdAt: -1,
                        _id: -1
                    })
                    .skip(skip)
                    .limit(limit)
                    .lean(),

                commentModel.countDocuments(filter)
            ]);

        const commentIds = comments.map(
            (comment) => comment._id
        );

        // Count replies for each main comment

        const replyCounts = await commentModel.aggregate([
            {
                $match: {
                    experience: experience._id,
                    parentComment: {
                        $in: commentIds
                    },
                    isDeleted: false
                }
            },
            {
                $group: {
                    _id: "$parentComment",
                    count: {
                        $sum: 1
                    }
                }
            }
        ]);

        const countMap = new Map();

        for (const item of replyCounts) {
            countMap.set(
                item._id.toString(),
                item.count
            );
        }

        const formattedComments = comments.map(
            (comment) => ({
                ...comment,

                content: comment.isDeleted
                    ? "[Comment deleted]"
                    : comment.content,

                author: comment.isDeleted
                    ? null
                    : comment.author,

                repliesCount:
                    countMap.get(
                        comment._id.toString()
                    ) || 0
            })
        );

        return res.status(200).json({
            success: true,
            comments: formattedComments,

            pagination: {
                currentPage: page,
                limit,
                totalComments,
                totalPages: Math.ceil(
                    totalComments / limit
                ),
                hasNextPage:
                    page * limit < totalComments,
                hasPreviousPage: page > 1
            }
        });

    } catch (error) {
        console.error(
            "Get comments error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve comments"
        });
    }
};

// ---------------- GET COMMENT REPLIES ----------------

const getReplies = async (req, res) => {
    try {
        const { id, commentId } = req.params;

        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;

        const skip = (page - 1) * limit;

        const experience = await experienceModel.exists({
            _id: id
        });

        if (!experience) {
            return res.status(404).json({
                success: false,
                message: "Interview experience not found"
            });
        }

        const parent = await commentModel.exists({
            _id: commentId,
            experience: id,
            parentComment: null
        });

        if (!parent) {
            return res.status(404).json({
                success: false,
                message: "Parent comment not found"
            });
        }

        const filter = {
            experience: id,
            parentComment: commentId,
            isDeleted: false
        };

        const [replies, totalReplies] =
            await Promise.all([
                commentModel.find(filter)
                    .populate("author", AUTHOR_FIELDS)
                    .sort({
                        createdAt: 1,
                        _id: 1
                    })
                    .skip(skip)
                    .limit(limit)
                    .lean(),

                commentModel.countDocuments(filter)
            ]);

        return res.status(200).json({
            success: true,
            replies,

            pagination: {
                currentPage: page,
                limit,
                totalReplies,
                totalPages: Math.ceil(
                    totalReplies / limit
                ),
                hasNextPage:
                    page * limit < totalReplies,
                hasPreviousPage: page > 1
            }
        });

    } catch (error) {
        console.error(
            "Get replies error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve replies"
        });
    }
};

// ---------------- UPDATE COMMENT ----------------

const updateComment = async (req, res) => {
    try {
        const { id, commentId } = req.params;
        const { content } = req.body;

        const experience = await experienceModel.exists({
            _id: id
        });

        if (!experience) {
            return res.status(404).json({
                success: false,
                message: "Interview experience not found"
            });
        }

        const comment = await commentModel.findOne({
            _id: commentId,
            experience: id,
            isDeleted: false
        });

        if (!comment) {
            return res.status(404).json({
                success: false,
                message: "Comment not found"
            });
        }

        if (!comment.author.equals(req.user._id)) {
            return res.status(403).json({
                success: false,
                message: "You can only edit your own comments"
            });
        }

        const updatedComment =
            await commentModel.findOneAndUpdate(
                {
                    _id: commentId,
                    experience: id,
                    author: req.user._id,
                    isDeleted: false
                },
                {
                    $set: {
                        content,
                        isEdited: true
                    }
                },
                {
                    new: true,
                    runValidators: true
                }
            ).populate(
                "author",
                AUTHOR_FIELDS
            );

        if (!updatedComment) {
            return res.status(404).json({
                success: false,
                message: "Comment no longer exists"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Comment updated successfully",
            comment: updatedComment
        });

    } catch (error) {
        console.error(
            "Update comment error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to update comment"
        });
    }
};

// ---------------- DELETE COMMENT ----------------

const deleteComment = async (req, res) => {
    try {
        const { id, commentId } = req.params;

        const experience = await experienceModel.exists({
            _id: id
        });

        if (!experience) {
            return res.status(404).json({
                success: false,
                message: "Interview experience not found"
            });
        }

        const comment = await commentModel.findOne({
            _id: commentId,
            experience: id,
            isDeleted: false
        });

        if (!comment) {
            return res.status(404).json({
                success: false,
                message: "Comment not found"
            });
        }

        const isOwner = comment.author.equals(
            req.user._id
        );

        const isAdmin = req.user.role === "admin";

        if (!isOwner && !isAdmin) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to delete this comment"
            });
        }

        const filter = {
            _id: commentId,
            experience: id,
            isDeleted: false
        };

        if (!isAdmin) {
            filter.author = req.user._id;
        }

        // Soft delete to preserve reply threads

        const deletedComment =
            await commentModel.findOneAndUpdate(
                filter,
                {
                    $set: {
                        content: "[Comment deleted]",
                        isDeleted: true
                    }
                },
                {
                    new: true
                }
            );

        if (!deletedComment) {
            return res.status(404).json({
                success: false,
                message: "Comment no longer exists"
            });
        }

        const commentsCount =
            await commentModel.countDocuments({
                experience: id,
                isDeleted: false
            });

        return res.status(200).json({
            success: true,
            message: "Comment deleted successfully",
            commentsCount
        });

    } catch (error) {
        console.error(
            "Delete comment error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to delete comment"
        });
    }
};

module.exports = {
    createComment,
    getComments,
    getReplies,
    updateComment,
    deleteComment
};