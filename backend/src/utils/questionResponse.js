const answerModel = require("../models/answer.model");

// ---------------- GET VOTE DETAILS ----------------

const getVoteDetails = (document, userId) => {
    const votes = document.votes || [];

    const upvotesCount = votes.filter(
        (vote) => vote.value === 1
    ).length;

    const downvotesCount = votes.filter(
        (vote) => vote.value === -1
    ).length;

    const existingVote = votes.find(
        (vote) =>
            vote.user.toString() === userId.toString()
    );

    return {
        upvotesCount,
        downvotesCount,

        voteScore:
            upvotesCount - downvotesCount,

        userVote:
            existingVote ? existingVote.value : 0
    };
};

// ---------------- FORMAT SINGLE QUESTION ----------------

const formatQuestion = (
    question,
    userId,
    answersCount = 0
) => {
    const data =
        typeof question.toObject === "function"
            ? question.toObject()
            : { ...question };

    const formattedQuestion = {
        ...data,

        ...getVoteDetails(data, userId),

        acceptedAnswer:
            data.acceptedAnswer || null,

        isSolved:
            Boolean(data.acceptedAnswer),

        answersCount
    };

    delete formattedQuestion.votes;

    return formattedQuestion;
};

// ---------------- FORMAT MULTIPLE QUESTIONS ----------------

const formatQuestions = async (
    questions,
    userId
) => {
    if (questions.length === 0) {
        return [];
    }

    const questionIds = questions.map(
        (question) => question._id
    );

    const answerCounts =
        await answerModel.aggregate([
            {
                $match: {
                    question: {
                        $in: questionIds
                    }
                }
            },

            {
                $group: {
                    _id: "$question",

                    count: {
                        $sum: 1
                    }
                }
            }
        ]);

    const countMap = new Map();

    for (const item of answerCounts) {
        countMap.set(
            item._id.toString(),
            item.count
        );
    }

    return questions.map((question) => {
        const count =
            countMap.get(
                question._id.toString()
            ) || 0;

        return formatQuestion(
            question,
            userId,
            count
        );
    });
};

// ---------------- FORMAT SINGLE ANSWER ----------------

const formatAnswer = (
    answer,
    userId,
    acceptedAnswerId = null
) => {
    const data =
        typeof answer.toObject === "function"
            ? answer.toObject()
            : { ...answer };

    const formattedAnswer = {
        ...data,

        ...getVoteDetails(data, userId),

        isAccepted:
            Boolean(acceptedAnswerId) &&
            data._id.toString() ===
                acceptedAnswerId.toString()
    };

    delete formattedAnswer.votes;

    return formattedAnswer;
};

module.exports = {
    getVoteDetails,
    formatQuestion,
    formatQuestions,
    formatAnswer
};