const questionModel = require("../models/question.model");
const answerModel = require("../models/answer.model");

// ---------------- ACCEPT ANSWER ----------------

const acceptAnswer = async (req, res) => {
    try {
        const { id, answerId } = req.params;

        const question =
            await questionModel.findById(id)
                .select("author acceptedAnswer");

        if (!question) {
            return res.status(404).json({
                success: false,
                message: "Question not found"
            });
        }

        if (!question.author.equals(req.user._id)) {
            return res.status(403).json({
                success: false,
                message: "Only the question author can accept an answer"
            });
        }

        const answer =
            await answerModel.exists({
                _id: answerId,
                question: id
            });

        if (!answer) {
            return res.status(404).json({
                success: false,
                message: "Answer does not belong to this question"
            });
        }

        const updatedQuestion =
            await questionModel.findOneAndUpdate(
                {
                    _id: id,
                    author: req.user._id
                },

                {
                    $set: {
                        acceptedAnswer: answerId
                    }
                },

                {
                    new: true
                }
            ).select("acceptedAnswer");

        if (!updatedQuestion) {
            return res.status(404).json({
                success: false,
                message: "Question no longer exists"
            });
        }

        // Verify that the answer still exists

        const answerExists =
            await answerModel.exists({
                _id: answerId,
                question: id
            });

        if (!answerExists) {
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

            return res.status(409).json({
                success: false,
                message: "Answer was removed during acceptance"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Answer accepted successfully",

            acceptedAnswer:
                updatedQuestion.acceptedAnswer,

            isSolved: true
        });

    } catch (error) {
        console.error(
            "Accept answer error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to accept answer"
        });
    }
};

// ---------------- UNACCEPT ANSWER ----------------

const unacceptAnswer = async (req, res) => {
    try {
        const { id } = req.params;

        const question =
            await questionModel.findById(id)
                .select("author");

        if (!question) {
            return res.status(404).json({
                success: false,
                message: "Question not found"
            });
        }

        if (!question.author.equals(req.user._id)) {
            return res.status(403).json({
                success: false,
                message: "Only the question author can unaccept an answer"
            });
        }

        const updatedQuestion =
            await questionModel.findOneAndUpdate(
                {
                    _id: id,
                    author: req.user._id
                },

                {
                    $set: {
                        acceptedAnswer: null
                    }
                },

                {
                    new: true
                }
            );

        if (!updatedQuestion) {
            return res.status(404).json({
                success: false,
                message: "Question no longer exists"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Accepted answer removed successfully",
            acceptedAnswer: null,
            isSolved: false
        });

    } catch (error) {
        console.error(
            "Unaccept answer error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to unaccept answer"
        });
    }
};

module.exports = {
    acceptAnswer,
    unacceptAnswer
};