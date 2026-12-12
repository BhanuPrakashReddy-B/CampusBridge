const conversationModel =
    require("../models/conversation.model");

const messageModel =
    require("../models/message.model");

const messageRequestModel =
    require("../models/messageRequest.model");

const {
    isUserOnline
} = require("../sockets/presence");

// ---------------- EMIT TO USERS ----------------

const emitToUsers = (
    io,
    userIds,
    event,
    data
) => {
    const uniqueIds = [
        ...new Set(
            userIds.map(id => id.toString())
        )
    ];

    const rooms = uniqueIds.map(
        id => `user:${id}`
    );

    io.to(rooms).emit(event, data);
};

// ---------------- CONVERSATION EVENTS ----------------

const emitConversationEvent = async (
    io,
    req,
    event,
    response
) => {
    const conversationId = req.params.id;

    const conversation =
        await conversationModel.findOne({
            _id: conversationId,
            participants: req.user._id
        }).select("participants");

    if (!conversation) {
        return;
    }

    let data;

    // ---------------- NEW MESSAGE ----------------

    if (event === "message:new") {
        if (!response.data) {
            return;
        }

        data = {
            conversationId,
            message: response.data
        };
    }

    // ---------------- DELETED MESSAGE ----------------

    if (event === "message:deleted") {
        if (!response.data) {
            return;
        }

        data = {
            conversationId,

            messageId:
                response.data._id,

            message:
                response.data
        };
    }

    // ---------------- READ RECEIPTS ----------------

    if (event === "message:read") {
        if (!response.modifiedCount) {
            return;
        }

        const lastReadMessage =
            await messageModel.findOne({
                _id: response.lastReadMessageId,
                conversation: conversationId
            }).select("createdAt");

        if (!lastReadMessage) {
            return;
        }

        data = {
            conversationId,

            readBy:
                req.user._id,

            lastReadMessageId:
                lastReadMessage._id,

            lastReadMessageCreatedAt:
                lastReadMessage.createdAt,

            modifiedCount:
                response.modifiedCount,

            readAt:
                response.readAt
        };
    }

    if (!data) {
        return;
    }

    emitToUsers(
        io,
        conversation.participants,
        event,
        data
    );
};

// ---------------- MESSAGE REQUEST EVENTS ----------------

const emitRequestEvent = async (
    io,
    req,
    event,
    response
) => {
    const requestId =
        response.request?._id ||
        response.requestId;

    if (!requestId) {
        return;
    }

    const request =
        await messageRequestModel.findOne({
            _id: requestId,

            $or: [
                {
                    sender: req.user._id
                },
                {
                    receiver: req.user._id
                }
            ]
        })
        .populate(
            "sender",
            "name username avatar graduationYear department"
        )
        .populate(
            "receiver",
            "name username avatar graduationYear department"
        )
        .lean();

    if (!request?.sender || !request?.receiver) {
        return;
    }

    const senderId = request.sender._id;
    const receiverId = request.receiver._id;

    const expectedStatus = {
        "request:new": "pending",
        "request:accepted": "accepted",
        "request:rejected": "rejected",
        "request:cancelled": "cancelled"
    };

    // Avoid emitting an outdated request status

    if (request.status !== expectedStatus[event]) {
        return;
    }

    const data = {
        requestId: request._id,
        status: request.status,
        request,

        conversationId:
            response.conversationId || null
    };

    if (event === "request:accepted") {
        data.presence = [
            {
                userId: senderId,
                isOnline: isUserOnline(senderId)
            },
            {
                userId: receiverId,
                isOnline: isUserOnline(receiverId)
            }
        ];
    }

    emitToUsers(
        io,
        [senderId, receiverId],
        event,
        data
    );
};

// ---------------- SOCKET EVENT MIDDLEWARE ----------------

const emitSocketEvent = (event) => {
    return (req, res, next) => {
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
                    !responseBody?.success
                ) {
                    return;
                }

                const io = req.app.get("io");

                if (!io) {
                    return;
                }

                if (event.startsWith("message:")) {
                    await emitConversationEvent(
                        io,
                        req,
                        event,
                        responseBody
                    );
                }

                if (event.startsWith("request:")) {
                    await emitRequestEvent(
                        io,
                        req,
                        event,
                        responseBody
                    );
                }

            } catch (error) {
                console.error(
                    `Socket event error (${event}):`,
                    error.message
                );
            }
        });

        next();
    };
};

module.exports = emitSocketEvent;