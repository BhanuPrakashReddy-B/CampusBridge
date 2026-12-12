const questionModel = require("../models/question.model");
const answerModel = require("../models/answer.model");

const {
    getVoteDetails
} = require("../utils/questionResponse");

// ---------------- UPDATE VOTE ----------------

const updateVote = async (model, filter, userId, value) => {
    const newVotes = value === 0
        ? []
        : [
            {
                user: userId,
                value
            }
        ];

    const document = await model.findOneAndUpdate(
        filter,
        [
            {
                $set: {
                    votes: {
                        $concatArrays: [
                            {
                                $filter: {
                                    input: {
                                        $ifNull: ["$votes", []]
                                    },
                                    as: "vote",
                                    cond: {
                                        $ne: ["$$vote.user", userId]
                                    }
                                }
                            },
                            newVotes
                        ]
                    }
                }
            },
            {
                $set: {
                    voteScore: {
                        $sum: "$votes.value"
                    }
                }
            }
        ],
        {
            updatePipeline: true,
            returnDocument: "after",
            timestamps: false
        }
    );

    return document;
};

// ---------------- VOTE QUESTION ----------------

const voteQuestion = async (req, res) => {
    try {
        const { id } = req.params;
        const { value } = req.body;

        const question = await questionModel.findById(id)
            .select("author");

        if (!question) {
            return res.status(404).json({
                success: false,
                message: "Question not found"
            });
        }

        if (question.author.equals(req.user._id)) {
            return res.status(403).json({
                success: false,
                message: "You cannot vote on your own question"
            });
        }

        const updatedQuestion = await updateVote(
            questionModel,
            {
                _id: id,
                author: {
                    $ne: req.user._id
                }
            },
            req.user._id,
            value
        );

        if (!updatedQuestion) {
            return res.status(404).json({
                success: false,
                message: "Question no longer exists"
            });
        }

        return res.status(200).json({
            success: true,
            message: value === 0
                ? "Vote removed successfully"
                : "Vote saved successfully",
            ...getVoteDetails(
                updatedQuestion,
                req.user._id
            )
        });

    } catch (error) {
        console.error("Vote question error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to vote on question"
        });
    }
};

// ---------------- VOTE ANSWER ----------------

const voteAnswer = async (req, res) => {
    try {
        const { id, answerId } = req.params;
        const { value } = req.body;

        const question = await questionModel.exists({
            _id: id
        });

        if (!question) {
            return res.status(404).json({
                success: false,
                message: "Question not found"
            });
        }

        const answer = await answerModel.findOne({
            _id: answerId,
            question: id
        }).select("author");

        if (!answer) {
            return res.status(404).json({
                success: false,
                message: "Answer not found"
            });
        }

        if (answer.author.equals(req.user._id)) {
            return res.status(403).json({
                success: false,
                message: "You cannot vote on your own answer"
            });
        }

        const updatedAnswer = await updateVote(
            answerModel,
            {
                _id: answerId,
                question: id,
                author: {
                    $ne: req.user._id
                }
            },
            req.user._id,
            value
        );

        if (!updatedAnswer) {
            return res.status(404).json({
                success: false,
                message: "Answer no longer exists"
            });
        }

        return res.status(200).json({
            success: true,
            message: value === 0
                ? "Vote removed successfully"
                : "Vote saved successfully",
            ...getVoteDetails(
                updatedAnswer,
                req.user._id
            )
        });

    } catch (error) {
        console.error("Vote answer error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to vote on answer"
        });
    }
};

module.exports = {
    voteQuestion,
    voteAnswer
};