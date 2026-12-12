const mongoose = require("mongoose");

const experienceModel = require("../models/experience.model");
const questionModel = require("../models/question.model");
const answerModel = require("../models/answer.model");
const userModel = require("../models/user.model");

const MAX_BATCH_SIZE = 100;

const SOURCE_TYPES = [
    "interview_experience",
    "community_question",
    "community_answer"
];


// ---------------- FIELD SELECTION ----------------

const EXPERIENCE_FIELDS = [
    "author",
    "title",
    "company",
    "jobRole",
    "opportunityType",
    "interviewType",
    "interviewDate",
    "difficulty",
    "result",
    "description",
    "rounds",
    "preparationTips",
    "tags",
    "createdAt",
    "updatedAt"
].join(" ");

const QUESTION_FIELDS = [
    "author",
    "title",
    "description",
    "category",
    "tags",
    "voteScore",
    "acceptedAnswer",
    "createdAt",
    "updatedAt"
].join(" ");

const ANSWER_FIELDS = [
    "author",
    "question",
    "content",
    "voteScore",
    "createdAt",
    "updatedAt"
].join(" ");


// ---------------- FORMAT DATE ----------------

const formatDate = (value) => {

    if (!value) {
        return "";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return date.toISOString();
};


// ---------------- FORMAT INTERVIEW EXPERIENCE ----------------

const formatExperience = (experience) => {

    return {
        source_type: "interview_experience",
        source_id: experience._id.toString(),

        title: experience.title,
        company: experience.company,
        job_role: experience.jobRole,

        opportunity_type: experience.opportunityType,
        interview_type: experience.interviewType,
        interview_date: formatDate(experience.interviewDate),

        difficulty: experience.difficulty,
        result: experience.result,
        description: experience.description,

        rounds: (experience.rounds || []).map((round) => ({
            round_name: round.roundName,
            description: round.description,
            questions: round.questions || [],
            duration: round.duration || ""
        })),

        preparation_tips: experience.preparationTips || "",
        tags: experience.tags || [],

        created_at: formatDate(experience.createdAt),
        updated_at: formatDate(experience.updatedAt)
    };
};


// ---------------- FORMAT COMMUNITY QUESTION ----------------

const formatQuestion = (question) => {

    return {
        source_type: "community_question",
        source_id: question._id.toString(),

        title: question.title,
        description: question.description,
        category: question.category,

        tags: question.tags || [],
        vote_score: question.voteScore || 0,

        is_solved: Boolean(question.acceptedAnswer),

        created_at: formatDate(question.createdAt),
        updated_at: formatDate(question.updatedAt)
    };
};


// ---------------- FORMAT COMMUNITY ANSWER ----------------

const formatAnswer = (answer, question) => {

    const isAccepted =
        question.acceptedAnswer?.toString() ===
        answer._id.toString();

    return {
        source_type: "community_answer",
        source_id: answer._id.toString(),

        question_id: question._id.toString(),
        question_title: question.title,
        question_description: question.description,

        category: question.category,
        tags: question.tags || [],

        content: answer.content,
        vote_score: answer.voteScore || 0,

        is_accepted: isAccepted,

        created_at: formatDate(answer.createdAt),
        updated_at: formatDate(answer.updatedAt)
    };
};


// ---------------- GET ACTIVE AUTHOR IDS ----------------

const getActiveAuthorIds = async (records) => {

    const authorIds = [
        ...new Set(
            records
                .filter((record) => record.author)
                .map((record) => record.author.toString())
        )
    ];

    if (!authorIds.length) {
        return new Set();
    }

    const users = await userModel.find({
        _id: { $in: authorIds },
        isActive: true,
        role: "student"
    })
        .select("_id")
        .lean();

    return new Set(
        users.map((user) => user._id.toString())
    );
};


// ---------------- VALIDATE BATCH OPTIONS ----------------

const validateBatchOptions = (cursor, limit) => {

    if (
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > MAX_BATCH_SIZE
    ) {
        throw new Error(
            `Batch limit must be between 1 and ${MAX_BATCH_SIZE}`
        );
    }

    if (
        cursor !== null &&
        !mongoose.isObjectIdOrHexString(cursor)
    ) {
        throw new Error("Invalid knowledge cursor");
    }
};


// ---------------- CREATE BATCH QUERY ----------------

const createBatchQuery = (cursor) => {

    if (!cursor) {
        return {};
    }

    return {
        _id: {
            $gt: new mongoose.Types.ObjectId(cursor)
        }
    };
};


// ---------------- FORMAT BATCH RESPONSE ----------------

const createBatchResponse = (records, items, limit) => {

    const hasMore = records.length > limit;

    const currentRecords = records.slice(0, limit);

    const nextCursor =
        hasMore && currentRecords.length
            ? currentRecords[
                currentRecords.length - 1
            ]._id.toString()
            : null;

    return {
        items,
        count: items.length,
        has_more: hasMore,
        next_cursor: nextCursor
    };
};


// ---------------- GET INTERVIEW KNOWLEDGE ----------------

const getExperienceKnowledge = async (
    cursor = null,
    limit = 50
) => {

    validateBatchOptions(cursor, limit);

    const records = await experienceModel
        .find(createBatchQuery(cursor))
        .select(EXPERIENCE_FIELDS)
        .sort({ _id: 1 })
        .limit(limit + 1)
        .lean();

    const experiences = records.slice(0, limit);

    const activeAuthors = await getActiveAuthorIds(
        experiences
    );

    const items = experiences
        .filter((experience) =>
            experience.author &&
            activeAuthors.has(experience.author.toString())
        )
        .map(formatExperience);

    return createBatchResponse(records, items, limit);
};


// ---------------- GET QUESTION KNOWLEDGE ----------------

const getQuestionKnowledge = async (
    cursor = null,
    limit = 50
) => {

    validateBatchOptions(cursor, limit);

    const records = await questionModel
        .find(createBatchQuery(cursor))
        .select(QUESTION_FIELDS)
        .sort({ _id: 1 })
        .limit(limit + 1)
        .lean();

    const questions = records.slice(0, limit);

    const activeAuthors = await getActiveAuthorIds(
        questions
    );

    const items = questions
        .filter((question) =>
            question.author &&
            activeAuthors.has(question.author.toString())
        )
        .map(formatQuestion);

    return createBatchResponse(records, items, limit);
};


// ---------------- GET ANSWER KNOWLEDGE ----------------

const getAnswerKnowledge = async (
    cursor = null,
    limit = 50
) => {

    validateBatchOptions(cursor, limit);

    const records = await answerModel
        .find(createBatchQuery(cursor))
        .select(ANSWER_FIELDS)
        .sort({ _id: 1 })
        .limit(limit + 1)
        .lean();

    const answers = records.slice(0, limit);

    const questionIds = [
        ...new Set(
            answers
                .filter((answer) => answer.question)
                .map((answer) => answer.question.toString())
        )
    ];

    const questions = await questionModel.find({
        _id: { $in: questionIds }
    })
        .select(QUESTION_FIELDS)
        .lean();

    const activeAuthors = await getActiveAuthorIds([
        ...answers,
        ...questions
    ]);

    const questionMap = new Map(
        questions
            .filter((question) =>
                question.author &&
                activeAuthors.has(question.author.toString())
            )
            .map((question) => [
                question._id.toString(),
                question
            ])
    );

    const items = [];

    for (const answer of answers) {

        if (
            !answer.author ||
            !answer.question ||
            !activeAuthors.has(answer.author.toString())
        ) {
            continue;
        }

        const question = questionMap.get(
            answer.question.toString()
        );

        if (!question) {
            continue;
        }

        items.push(
            formatAnswer(answer, question)
        );
    }

    return createBatchResponse(records, items, limit);
};


// ---------------- GET COMMUNITY KNOWLEDGE ----------------

const getCommunityKnowledge = async (
    sourceType,
    cursor = null,
    limit = 50
) => {

    switch (sourceType) {

        case "interview_experience":
            return getExperienceKnowledge(cursor, limit);

        case "community_question":
            return getQuestionKnowledge(cursor, limit);

        case "community_answer":
            return getAnswerKnowledge(cursor, limit);

        default:
            throw new Error("Unsupported knowledge source type");
    }
};


module.exports = {
    SOURCE_TYPES,
    formatExperience,
    formatQuestion,
    formatAnswer,
    getExperienceKnowledge,
    getQuestionKnowledge,
    getAnswerKnowledge,
    getCommunityKnowledge
};