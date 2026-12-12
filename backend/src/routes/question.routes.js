const express = require("express");

const {
    createQuestion,
    getAllQuestions,
    getQuestionById,
    getMyQuestions,
    updateQuestion,
    deleteQuestion
} = require("../controllers/question.controller");

const {
    createAnswer,
    getAnswers,
    getMyAnswers,
    updateAnswer,
    deleteAnswer
} = require("../controllers/answer.controller");

const {
    voteQuestion,
    voteAnswer
} = require("../controllers/vote.controller");

const {
    acceptAnswer,
    unacceptAnswer
} = require("../controllers/acceptedAnswer.controller");

const {
    createQuestionValidator,
    updateQuestionValidator,
    questionIdValidator,
    paginationValidator,
    searchQuestionValidator,
    answerListValidator
} = require("../validators/question.validator");

const {
    createAnswerValidator,
    updateAnswerValidator,
    answerIdValidator
} = require("../validators/answer.validator");

const {
    voteValidator
} = require("../validators/vote.validator");

const {
    isLoggedIn
} = require("../middleware/auth.middleware");

const validate = require("../middleware/validate.middleware");

const router = express.Router();

// ---------------- QUESTION ROUTES ----------------

router.post(
    "/",
    isLoggedIn,
    createQuestionValidator,
    validate,
    createQuestion
);

router.get(
    "/",
    isLoggedIn,
    searchQuestionValidator,
    validate,
    getAllQuestions
);

// ---------------- MY QUESTIONS ----------------

router.get(
    "/my",
    isLoggedIn,
    paginationValidator,
    validate,
    getMyQuestions
);

// ---------------- MY ANSWERS ----------------

router.get(
    "/my-answers",
    isLoggedIn,
    paginationValidator,
    validate,
    getMyAnswers
);

// ---------------- QUESTION VOTING ----------------

router.put(
    "/:id/vote",
    isLoggedIn,
    questionIdValidator,
    voteValidator,
    validate,
    voteQuestion
);

// ---------------- ANSWER VOTING ----------------

router.put(
    "/:id/answers/:answerId/vote",
    isLoggedIn,
    questionIdValidator,
    answerIdValidator,
    voteValidator,
    validate,
    voteAnswer
);

// ---------------- ACCEPTED ANSWER ----------------

router.put(
    "/:id/answers/:answerId/accept",
    isLoggedIn,
    questionIdValidator,
    answerIdValidator,
    validate,
    acceptAnswer
);

router.delete(
    "/:id/accepted-answer",
    isLoggedIn,
    questionIdValidator,
    validate,
    unacceptAnswer
);

// ---------------- ANSWER ROUTES ----------------

router.post(
    "/:id/answers",
    isLoggedIn,
    questionIdValidator,
    createAnswerValidator,
    validate,
    createAnswer
);

router.get(
    "/:id/answers",
    isLoggedIn,
    questionIdValidator,
    answerListValidator,
    validate,
    getAnswers
);

router.patch(
    "/:id/answers/:answerId",
    isLoggedIn,
    questionIdValidator,
    answerIdValidator,
    updateAnswerValidator,
    validate,
    updateAnswer
);

router.delete(
    "/:id/answers/:answerId",
    isLoggedIn,
    questionIdValidator,
    answerIdValidator,
    validate,
    deleteAnswer
);

// ---------------- SINGLE QUESTION ----------------

router.get(
    "/:id",
    isLoggedIn,
    questionIdValidator,
    validate,
    getQuestionById
);

router.patch(
    "/:id",
    isLoggedIn,
    questionIdValidator,
    updateQuestionValidator,
    validate,
    updateQuestion
);

router.delete(
    "/:id",
    isLoggedIn,
    questionIdValidator,
    validate,
    deleteQuestion
);

module.exports = router;