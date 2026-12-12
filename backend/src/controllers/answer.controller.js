const answerModel = require("../models/answer.model");
const questionModel = require("../models/question.model");

const {
    formatAnswer
} = require("../utils/questionResponse");

const AUTHOR_FIELDS =
    "name username avatar department graduationYear isVerified";

// ---------------- CREATE ANSWER ----------------

const createAnswer = async (req, res) => {
    try {
        const { id } = req.params;
        const { content } = req.body;

        const question =
            await questionModel.findById(id)
                .select("acceptedAnswer");

        if (!question) {
            return res.status(404).json({
                success: false,
                message: "Question not found"
            });
        }

        const answer = await answerModel.create({
            question: id,
            author: req.user._id,
            content
        });

        // Prevent orphaned answers when a question is deleted

        const questionExists =
            await questionModel.exists({
                _id: id
            });

        if (!questionExists) {
            await answerModel.deleteOne({
                _id: answer._id
            });

            return res.status(409).json({
                success: false,
                message: "Question was removed"
            });
        }

        await answer.populate(
            "author",
            AUTHOR_FIELDS
        );

        const answersCount =
            await answerModel.countDocuments({
                question: id
            });

        return res.status(201).json({
            success: true,
            message: "Answer posted successfully",

            answer: formatAnswer(
                answer,
                req.user._id,
                question.acceptedAnswer
            ),

            answersCount
        });

    } catch (error) {
        console.error(
            "Create answer error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to post answer"
        });
    }
};

// ---------------- GET QUESTION ANSWERS ----------------

const getAnswers = async (req, res) => {
    try {
        const { id } = req.params;
        const { sort } = req.query;

        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;

        const skip = (page - 1) * limit;

        const question =
            await questionModel.findById(id)
                .select("acceptedAnswer");

        if (!question) {
            return res.status(404).json({
                success: false,
                message: "Question not found"
            });
        }

        let sortOption = {
            voteScore: -1,
            createdAt: -1,
            _id: -1
        };

        if (sort === "latest") {
            sortOption = {
                createdAt: -1,
                _id: -1
            };
        }

        if (sort === "oldest") {
            sortOption = {
                createdAt: 1,
                _id: 1
            };
        }

        // Accepted answer is always displayed first

        let acceptedAnswer = null;

        if (question.acceptedAnswer) {
            acceptedAnswer =
                await answerModel.findOne({
                    _id: question.acceptedAnswer,
                    question: id
                })
                .populate("author", AUTHOR_FIELDS)
                .lean();
        }

        const filter = {
            question: id
        };

        if (acceptedAnswer) {
            filter._id = {
                $ne: acceptedAnswer._id
            };
        }

        const includeAccepted =
            Boolean(acceptedAnswer) && page === 1;

        const remainingLimit =
            includeAccepted
                ? limit - 1
                : limit;

        const adjustedSkip =
            acceptedAnswer
                ? Math.max(0, skip - 1)
                : skip;

        const [answers, totalAnswers] =
            await Promise.all([
                remainingLimit > 0
                    ? answerModel.find(filter)
                        .populate("author", AUTHOR_FIELDS)
                        .sort(sortOption)
                        .skip(adjustedSkip)
                        .limit(remainingLimit)
                        .lean()
                    : Promise.resolve([]),

                answerModel.countDocuments({
                    question: id
                })
            ]);

        if (includeAccepted) {
            answers.unshift(acceptedAnswer);
        }

        const formattedAnswers = answers.map(
            (answer) =>
                formatAnswer(
                    answer,
                    req.user._id,
                    question.acceptedAnswer
                )
        );

        return res.status(200).json({
            success: true,
            answers: formattedAnswers,

            acceptedAnswer:
                acceptedAnswer
                    ? acceptedAnswer._id
                    : null,

            pagination: {
                currentPage: page,
                limit,
                totalAnswers,

                totalPages: Math.ceil(
                    totalAnswers / limit
                ),

                hasNextPage:
                    page * limit < totalAnswers,

                hasPreviousPage: page > 1
            }
        });

    } catch (error) {
        console.error(
            "Get answers error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve answers"
        });
    }
};

// ---------------- GET MY ANSWERS ----------------

const getMyAnswers = async (req, res) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;

        const skip = (page - 1) * limit;

        const filter = {
            author: req.user._id
        };

        const [answers, totalAnswers] =
            await Promise.all([
                answerModel.find(filter)
                    .populate("author", AUTHOR_FIELDS)
                    .populate(
                        "question",
                        "title category tags author acceptedAnswer createdAt"
                    )
                    .sort({
                        createdAt: -1,
                        _id: -1
                    })
                    .skip(skip)
                    .limit(limit)
                    .lean(),

                answerModel.countDocuments(filter)
            ]);

        const formattedAnswers = answers.map(
            (answer) =>
                formatAnswer(
                    answer,
                    req.user._id,
                    answer.question?.acceptedAnswer
                )
        );

        return res.status(200).json({
            success: true,
            answers: formattedAnswers,

            pagination: {
                currentPage: page,
                limit,
                totalAnswers,

                totalPages: Math.ceil(
                    totalAnswers / limit
                ),

                hasNextPage:
                    page * limit < totalAnswers,

                hasPreviousPage: page > 1
            }
        });

    } catch (error) {
        console.error(
            "Get my answers error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve your answers"
        });
    }
};

// ---------------- UPDATE ANSWER ----------------

const updateAnswer = async (req, res) => {
    try {
        const { id, answerId } = req.params;
        const { content } = req.body;

        const question =
            await questionModel.findById(id)
                .select("acceptedAnswer");

        if (!question) {
            return res.status(404).json({
                success: false,
                message: "Question not found"
            });
        }

        const answer =
            await answerModel.findOneAndUpdate(
                {
                    _id: answerId,
                    question: id,
                    author: req.user._id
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

        if (!answer) {
            const existingAnswer =
                await answerModel.exists({
                    _id: answerId,
                    question: id
                });

            if (!existingAnswer) {
                return res.status(404).json({
                    success: false,
                    message: "Answer not found"
                });
            }

            return res.status(403).json({
                success: false,
                message: "You can only edit your own answers"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Answer updated successfully",

            answer: formatAnswer(
                answer,
                req.user._id,
                question.acceptedAnswer
            )
        });

    } catch (error) {
        console.error(
            "Update answer error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to update answer"
        });
    }
};

// ---------------- DELETE ANSWER ----------------

const deleteAnswer = async (req, res) => {
    try {
        const { id, answerId } = req.params;

        const question =
            await questionModel.exists({
                _id: id
            });

        if (!question) {
            return res.status(404).json({
                success: false,
                message: "Question not found"
            });
        }

        const filter = {
            _id: answerId,
            question: id
        };

        if (req.user.role !== "admin") {
            filter.author = req.user._id;
        }

        const answer =
            await answerModel.findOneAndDelete(
                filter
            );

        if (!answer) {
            const existingAnswer =
                await answerModel.exists({
                    _id: answerId,
                    question: id
                });

            if (!existingAnswer) {
                return res.status(404).json({
                    success: false,
                    message: "Answer not found"
                });
            }

            return res.status(403).json({
                success: false,
                message: "You are not authorized to delete this answer"
            });
        }

        // Clear accepted answer if the deleted answer was accepted

        let cleanupPending = false;

        try {
            await questionModel.updateOne(
                {
                    _id: id,
                    acceptedAnswer: answerId
                },

                {
                    $set: {
                        acceptedAnswer: null
                    }
                }
            );

        } catch (cleanupError) {
            cleanupPending = true;

            console.error(
                "Accepted answer cleanup error:",
                cleanupError.message
            );
        }

        const [answersCount, updatedQuestion] =
            await Promise.all([
                answerModel.countDocuments({
                    question: id
                }),

                questionModel.findById(id)
                    .select("acceptedAnswer")
            ]);

        return res.status(200).json({
            success: true,
            message: "Answer deleted successfully",
            answersCount,
            cleanupPending,

            acceptedAnswer:
                updatedQuestion?.acceptedAnswer || null,

            isSolved:
                Boolean(updatedQuestion?.acceptedAnswer)
        });

    } catch (error) {
        console.error(
            "Delete answer error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to delete answer"
        });
    }
};

module.exports = {
    createAnswer,
    getAnswers,
    getMyAnswers,
    updateAnswer,
    deleteAnswer
};