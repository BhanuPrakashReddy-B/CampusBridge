const experienceModel =
    require("../models/experience.model");

const commentModel =
    require("../models/comment.model");

const questionModel =
    require("../models/question.model");

const answerModel =
    require("../models/answer.model");

const messageRequestModel =
    require("../models/messageRequest.model");

const {
    createNotification
} = require("../services/notification.service");

// ---------------- EXPERIENCE LIKE ----------------

const notifyExperienceLike = async (
    io,
    userId,
    experienceId,
    response
) => {
    if (response.isLiked !== true) {
        return;
    }

    const experience =
        await experienceModel.findById(
            experienceId
        ).select("author likes");

    if (!experience) {
        return;
    }

    const isLiked = experience.likes.some(
        id => id.toString() === userId.toString()
    );

    if (!isLiked) {
        return;
    }

    await createNotification(io, {
        recipient: experience.author,
        sender: userId,
        type: "experience_like",
        message: "liked your interview experience.",
        referenceId: experience._id,
        referenceType: "Experience"
    });
};

// ---------------- EXPERIENCE COMMENT ----------------

const notifyExperienceComment = async (
    io,
    userId,
    experienceId,
    response
) => {
    const commentId = response.comment?._id;

    if (!commentId) {
        return;
    }

    const comment =
        await commentModel.findOne({
            _id: commentId,
            experience: experienceId,
            author: userId,
            isDeleted: false
        }).select("parentComment");

    if (!comment) {
        return;
    }

    // Reply to an existing comment

    if (comment.parentComment) {
        const parentComment =
            await commentModel.findOne({
                _id: comment.parentComment,
                experience: experienceId,
                isDeleted: false
            }).select("author");

        if (!parentComment) {
            return;
        }

        await createNotification(io, {
            recipient: parentComment.author,
            sender: userId,
            type: "comment_reply",
            message: "replied to your comment.",
            referenceId: experienceId,
            referenceType: "Experience",
            eventId: comment._id
        });

        return;
    }

    // Comment on an interview experience

    const experience =
        await experienceModel.findById(
            experienceId
        ).select("author");

    if (!experience) {
        return;
    }

    await createNotification(io, {
        recipient: experience.author,
        sender: userId,
        type: "experience_comment",
        message: "commented on your interview experience.",
        referenceId: experience._id,
        referenceType: "Experience",
        eventId: comment._id
    });
};

// ---------------- QUESTION ANSWER ----------------

const notifyQuestionAnswer = async (
    io,
    userId,
    questionId,
    response
) => {
    const answerId =
        response.answer?._id ||
        response.data?._id;

    if (!answerId) {
        return;
    }

    const answer =
        await answerModel.findOne({
            _id: answerId,
            question: questionId,
            author: userId
        }).select("_id");

    if (!answer) {
        return;
    }

    const question =
        await questionModel.findById(
            questionId
        ).select("author");

    if (!question) {
        return;
    }

    await createNotification(io, {
        recipient: question.author,
        sender: userId,
        type: "question_answer",
        message: "answered your question.",
        referenceId: question._id,
        referenceType: "Question",
        eventId: answer._id
    });
};

// ---------------- ANSWER ACCEPTED ----------------

const notifyAcceptedAnswer = async (
    io,
    userId,
    questionId,
    answerId
) => {
    const question =
        await questionModel.findOne({
            _id: questionId,
            author: userId,
            acceptedAnswer: answerId
        }).select("acceptedAnswer");

    if (!question) {
        return;
    }

    const answer =
        await answerModel.findOne({
            _id: answerId,
            question: questionId
        }).select("author");

    if (!answer) {
        return;
    }

    await createNotification(io, {
        recipient: answer.author,
        sender: userId,
        type: "answer_accepted",
        message: "accepted your answer.",
        referenceId: question._id,
        referenceType: "Question",
        eventId: answer._id
    });
};

// ---------------- NEW MESSAGE REQUEST ----------------

const notifyMessageRequest = async (
    io,
    userId,
    response
) => {
    const requestId = response.request?._id;

    if (!requestId) {
        return;
    }

    const request =
        await messageRequestModel.findOne({
            _id: requestId,
            sender: userId,
            status: "pending"
        });

    if (!request) {
        return;
    }

    await createNotification(io, {
        recipient: request.receiver,
        sender: userId,
        type: "message_request",
        message: "sent you a message request.",
        referenceId: request._id,
        referenceType: "MessageRequest",

        eventId:
            request.updatedAt.toISOString()
    });
};

// ---------------- MESSAGE REQUEST ACCEPTED ----------------

const notifyAcceptedRequest = async (
    io,
    userId,
    requestId,
    response
) => {
    if (!response.conversationId) {
        return;
    }

    const request =
        await messageRequestModel.findOne({
            _id: requestId,
            receiver: userId,
            status: "accepted"
        });

    if (!request) {
        return;
    }

    await createNotification(io, {
        recipient: request.sender,
        sender: userId,
        type: "request_accepted",
        message: "accepted your message request.",
        referenceId: response.conversationId,
        referenceType: "Conversation",
        eventId: request._id
    });
};

// ---------------- PROCESS NOTIFICATION ----------------

const processNotification = async (
    req,
    response,
    path
) => {
    const io = req.app.get("io");
    const userId = req.user._id;

    const method = req.method;

    let match;

    // Experience like

    match = path.match(
        /^\/api\/experiences\/([a-f0-9]{24})\/like$/i
    );

    if (method === "PUT" && match) {
        return notifyExperienceLike(
            io,
            userId,
            match[1],
            response
        );
    }

    // Experience comment or reply

    match = path.match(
        /^\/api\/experiences\/([a-f0-9]{24})\/comments$/i
    );

    if (method === "POST" && match) {
        return notifyExperienceComment(
            io,
            userId,
            match[1],
            response
        );
    }

    // New answer

    match = path.match(
        /^\/api\/questions\/([a-f0-9]{24})\/answers$/i
    );

    if (method === "POST" && match) {
        return notifyQuestionAnswer(
            io,
            userId,
            match[1],
            response
        );
    }

    // Accept answer

    match = path.match(
        /^\/api\/questions\/([a-f0-9]{24})\/answers\/([a-f0-9]{24})\/accept$/i
    );

    if (
        ["PATCH", "PUT"].includes(method) &&
        match
    ) {
        return notifyAcceptedAnswer(
            io,
            userId,
            match[1],
            match[2]
        );
    }

    // New message request

    if (
        method === "POST" &&
        path === "/api/message-requests"
    ) {
        return notifyMessageRequest(
            io,
            userId,
            response
        );
    }

    // Accept message request

    match = path.match(
        /^\/api\/message-requests\/([a-f0-9]{24})\/accept$/i
    );

    if (method === "PATCH" && match) {
        return notifyAcceptedRequest(
            io,
            userId,
            match[1],
            response
        );
    }
};

// ---------------- NOTIFICATION MIDDLEWARE ----------------

const notificationMiddleware = (
    req,
    res,
    next
) => {
    const path =
        req.originalUrl
            .split("?")[0]
            .replace(/\/+$/, "");

    const supportedPaths = [
        /^\/api\/experiences\/[a-f0-9]{24}\/like$/i,
        /^\/api\/experiences\/[a-f0-9]{24}\/comments$/i,
        /^\/api\/questions\/[a-f0-9]{24}\/answers$/i,
        /^\/api\/questions\/[a-f0-9]{24}\/answers\/[a-f0-9]{24}\/accept$/i,
        /^\/api\/message-requests$/i,
        /^\/api\/message-requests\/[a-f0-9]{24}\/accept$/i
    ];

    const supportedMethods = [
        "POST",
        "PUT",
        "PATCH"
    ];

    const isSupported =
        supportedMethods.includes(req.method) &&
        supportedPaths.some(
            pattern => pattern.test(path)
        );

    if (!isSupported) {
        return next();
    }

    const originalJson = res.json;

    let responseBody;

    res.json = function (body) {
        responseBody = body;

        return originalJson.call(this, body);
    };

    res.once("finish", async () => {
        try {
            if (
                res.statusCode < 200 ||
                res.statusCode >= 300 ||
                !responseBody?.success ||
                !req.user
            ) {
                return;
            }

            await processNotification(
                req,
                responseBody,
                path
            );

        } catch (error) {
            console.error(
                "Notification middleware error:",
                error.message
            );
        }
    });

    next();
};

module.exports = notificationMiddleware;