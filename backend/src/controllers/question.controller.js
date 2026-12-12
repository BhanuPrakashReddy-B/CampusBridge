const questionModel = require("../models/question.model");
const answerModel = require("../models/answer.model");

const {
    formatQuestion,
    formatQuestions
} = require("../utils/questionResponse");

const AUTHOR_FIELDS =
    "name username avatar department graduationYear isVerified";

const ALLOWED_FIELDS = [
    "title",
    "description",
    "category",
    "tags"
];

// ---------------- ESCAPE REGEX ----------------

const escapeRegex = (value) => {
    return value.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
    );
};

// ---------------- EXTRACT QUESTION DATA ----------------

const getQuestionData = (body) => {
    const data = {};

    for (const field of ALLOWED_FIELDS) {
        if (body[field] !== undefined) {
            data[field] = body[field];
        }
    }

    if (data.tags) {
        data.tags = [
            ...new Set(
                data.tags.map(
                    (tag) => tag.trim().toLowerCase()
                )
            )
        ];
    }

    return data;
};

// ---------------- CREATE QUESTION ----------------

const createQuestion = async (req, res) => {
    try {
        const data = getQuestionData(req.body);

        const question = await questionModel.create({
            ...data,
            author: req.user._id
        });

        await question.populate(
            "author",
            AUTHOR_FIELDS
        );

        return res.status(201).json({
            success: true,
            message: "Question created successfully",

            question: formatQuestion(
                question,
                req.user._id
            )
        });

    } catch (error) {
        console.error(
            "Create question error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to create question"
        });
    }
};

// ---------------- GET ALL QUESTIONS ----------------

const getAllQuestions = async (req, res) => {
    try {
        const {
            search,
            category,
            tag,
            status,
            sort
        } = req.query;

        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;

        const skip = (page - 1) * limit;

        const filter = {};

        // Search questions

        if (search) {
            const searchRegex = new RegExp(
                escapeRegex(search),
                "i"
            );

            filter.$or = [
                { title: searchRegex },
                { description: searchRegex },
                { tags: searchRegex }
            ];
        }

        // Category filter

        if (category) {
            filter.category = category;
        }

        // Tag filter

        if (tag) {
            filter.tags = tag.toLowerCase();
        }

        // Question status filter

        if (status === "solved") {
            filter.acceptedAnswer = {
                $ne: null
            };
        }

        if (status === "unsolved") {
            filter.acceptedAnswer = null;
        }

        if (status === "unanswered") {
            const answeredQuestionIds =
                await answerModel.distinct(
                    "question"
                );

            filter._id = {
                $nin: answeredQuestionIds
            };
        }

        // Sorting

        let sortOption = {
            createdAt: -1,
            _id: -1
        };

        if (sort === "oldest") {
            sortOption = {
                createdAt: 1,
                _id: 1
            };
        }

        if (sort === "popular") {
            sortOption = {
                views: -1,
                voteScore: -1,
                createdAt: -1,
                _id: -1
            };
        }

        if (sort === "top") {
            sortOption = {
                voteScore: -1,
                createdAt: -1,
                _id: -1
            };
        }

        const [questions, totalQuestions] =
            await Promise.all([
                questionModel.find(filter)
                    .populate("author", AUTHOR_FIELDS)
                    .sort(sortOption)
                    .skip(skip)
                    .limit(limit)
                    .lean(),

                questionModel.countDocuments(filter)
            ]);

        const formattedQuestions =
            await formatQuestions(
                questions,
                req.user._id
            );

        const results = formattedQuestions.map(
            (question) => ({
                ...question,

                description:
                    question.description.length > 300
                        ? question.description.slice(0, 300) + "..."
                        : question.description
            })
        );

        return res.status(200).json({
            success: true,
            questions: results,

            pagination: {
                currentPage: page,
                limit,
                totalQuestions,

                totalPages: Math.ceil(
                    totalQuestions / limit
                ),

                hasNextPage:
                    page * limit < totalQuestions,

                hasPreviousPage: page > 1
            }
        });

    } catch (error) {
        console.error(
            "Get questions error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve questions"
        });
    }
};

// ---------------- GET SINGLE QUESTION ----------------

const getQuestionById = async (req, res) => {
    try {
        const { id } = req.params;

        const question =
            await questionModel.findByIdAndUpdate(
                id,

                {
                    $inc: {
                        views: 1
                    }
                },

                {
                    new: true,
                    timestamps: false
                }
            ).populate(
                "author",
                AUTHOR_FIELDS
            );

        if (!question) {
            return res.status(404).json({
                success: false,
                message: "Question not found"
            });
        }

        const answersCount =
            await answerModel.countDocuments({
                question: id
            });

        return res.status(200).json({
            success: true,

            question: formatQuestion(
                question,
                req.user._id,
                answersCount
            )
        });

    } catch (error) {
        console.error(
            "Get question error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve question"
        });
    }
};

// ---------------- GET MY QUESTIONS ----------------

const getMyQuestions = async (req, res) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;

        const skip = (page - 1) * limit;

        const filter = {
            author: req.user._id
        };

        const [questions, totalQuestions] =
            await Promise.all([
                questionModel.find(filter)
                    .populate("author", AUTHOR_FIELDS)
                    .sort({
                        createdAt: -1,
                        _id: -1
                    })
                    .skip(skip)
                    .limit(limit)
                    .lean(),

                questionModel.countDocuments(filter)
            ]);

        const formattedQuestions =
            await formatQuestions(
                questions,
                req.user._id
            );

        return res.status(200).json({
            success: true,
            questions: formattedQuestions,

            pagination: {
                currentPage: page,
                limit,
                totalQuestions,

                totalPages: Math.ceil(
                    totalQuestions / limit
                ),

                hasNextPage:
                    page * limit < totalQuestions,

                hasPreviousPage: page > 1
            }
        });

    } catch (error) {
        console.error(
            "Get my questions error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve your questions"
        });
    }
};

// ---------------- UPDATE QUESTION ----------------

const updateQuestion = async (req, res) => {
    try {
        const { id } = req.params;

        const updates = getQuestionData(req.body);

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid fields provided for update"
            });
        }

        const question =
            await questionModel.findOneAndUpdate(
                {
                    _id: id,
                    author: req.user._id
                },

                {
                    $set: {
                        ...updates,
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

        if (!question) {
            const existingQuestion =
                await questionModel.exists({
                    _id: id
                });

            if (!existingQuestion) {
                return res.status(404).json({
                    success: false,
                    message: "Question not found"
                });
            }

            return res.status(403).json({
                success: false,
                message: "You can only update your own questions"
            });
        }

        const answersCount =
            await answerModel.countDocuments({
                question: id
            });

        return res.status(200).json({
            success: true,
            message: "Question updated successfully",

            question: formatQuestion(
                question,
                req.user._id,
                answersCount
            )
        });

    } catch (error) {
        console.error(
            "Update question error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to update question"
        });
    }
};

// ---------------- DELETE QUESTION ----------------

const deleteQuestion = async (req, res) => {
    try {
        const { id } = req.params;

        const filter = {
            _id: id
        };

        if (req.user.role !== "admin") {
            filter.author = req.user._id;
        }

        const question =
            await questionModel.findOneAndDelete(
                filter
            );

        if (!question) {
            const existingQuestion =
                await questionModel.exists({
                    _id: id
                });

            if (!existingQuestion) {
                return res.status(404).json({
                    success: false,
                    message: "Question not found"
                });
            }

            return res.status(403).json({
                success: false,
                message: "You are not authorized to delete this question"
            });
        }

        let cleanupPending = false;

        try {
            await answerModel.deleteMany({
                question: id
            });

        } catch (cleanupError) {
            cleanupPending = true;

            console.error(
                "Answer cleanup error:",
                id,
                cleanupError.message
            );
        }

        return res.status(200).json({
            success: true,
            message: "Question deleted successfully",
            cleanupPending
        });

    } catch (error) {
        console.error(
            "Delete question error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to delete question"
        });
    }
};

module.exports = {
    createQuestion,
    getAllQuestions,
    getQuestionById,
    getMyQuestions,
    updateQuestion,
    deleteQuestion
};