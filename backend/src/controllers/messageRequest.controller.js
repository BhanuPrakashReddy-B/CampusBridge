const mongoose = require("mongoose");

const userModel = require("../models/user.model");

const messageRequestModel =
    require("../models/messageRequest.model");

const conversationModel =
    require("../models/conversation.model");

const generatePairKey =
    require("../utils/pairKey");

const USER_FIELDS =
    "name username avatar department graduationYear " +
    "company jobRole placementStatus isVerified";

// ---------------- SEND MESSAGE REQUEST ----------------

const sendMessageRequest = async (req, res) => {
    try {
        const { receiverId, message } = req.body;

        const senderId = req.user._id;

        if (senderId.toString() === receiverId.toLowerCase()) {
            return res.status(400).json({
                success: false,
                message: "You cannot send a request to yourself"
            });
        }

        const receiver =
            await userModel.findOne({
                _id: receiverId,
                isActive: true
            }).select(
                USER_FIELDS + " allowMessageRequests role"
            );

        if (!receiver) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        if (receiver.role !== "student") {
            return res.status(403).json({
                success: false,
                message: "Message requests are only available between students"
            });
        }

        if (req.user.role !== "student") {
            return res.status(403).json({
                success: false,
                message: "Only students can send message requests"
            });
        }

        if (!receiver.allowMessageRequests) {
            return res.status(403).json({
                success: false,
                message: "This user is not accepting message requests"
            });
        }

        const pairKey = generatePairKey(
            senderId,
            receiver._id
        );

        // Check existing conversation

        const conversation =
            await conversationModel.findOne({
                pairKey
            }).select("_id");

        if (conversation) {
            return res.status(409).json({
                success: false,
                message: "You already have a conversation with this user",

                conversationId:
                    conversation._id
            });
        }

        // Check existing request

        const existingRequest =
            await messageRequestModel.findOne({
                pairKey
            });

        let request;

        if (existingRequest) {
            if (existingRequest.status === "pending") {
                const isOutgoing =
                    existingRequest.sender.equals(
                        senderId
                    );

                return res.status(409).json({
                    success: false,

                    message: isOutgoing
                        ? "You have already sent a message request"
                        : "This user has already sent you a message request",

                    requestId:
                        existingRequest._id,

                    direction: isOutgoing
                        ? "outgoing"
                        : "incoming"
                });
            }

            if (existingRequest.status === "accepted") {
                return res.status(409).json({
                    success: false,
                    message: "Message request has already been accepted"
                });
            }

            if (existingRequest.status === "rejected") {
                return res.status(403).json({
                    success: false,
                    message: "A previous message request was rejected"
                });
            }

            // Reuse a cancelled request

            request =
                await messageRequestModel.findOneAndUpdate(
                    {
                        _id: existingRequest._id,
                        status: "cancelled"
                    },

                    {
                        $set: {
                            sender: senderId,
                            receiver: receiver._id,
                            message,
                            status: "pending",
                            respondedAt: null
                        }
                    },

                    {
                        new: true,
                        runValidators: true
                    }
                );

            if (!request) {
                return res.status(409).json({
                    success: false,
                    message: "Request status has changed. Please try again"
                });
            }

        } else {
            request =
                await messageRequestModel.create({
                    sender: senderId,
                    receiver: receiver._id,
                    pairKey,
                    message
                });
        }

        await request.populate([
            {
                path: "sender",
                select: USER_FIELDS
            },
            {
                path: "receiver",
                select: USER_FIELDS
            }
        ]);

        return res.status(201).json({
            success: true,
            message: "Message request sent successfully",
            request
        });

    } catch (error) {
        console.error(
            "Send message request error:",
            error.message
        );

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "A message request already exists between these users"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to send message request"
        });
    }
};

// ---------------- GET INCOMING REQUESTS ----------------

const getIncomingRequests = async (req, res) => {
    try {
        const { status } = req.query;

        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;

        const skip = (page - 1) * limit;

        const filter = {
            receiver: req.user._id
        };

        if (status) {
            filter.status = status;
        }

        const [requests, totalRequests] =
            await Promise.all([
                messageRequestModel.find(filter)
                    .populate("sender", USER_FIELDS)
                    .populate("receiver", USER_FIELDS)
                    .sort({
                        updatedAt: -1,
                        _id: -1
                    })
                    .skip(skip)
                    .limit(limit)
                    .lean(),

                messageRequestModel.countDocuments(
                    filter
                )
            ]);

        return res.status(200).json({
            success: true,
            requests,

            pagination: {
                currentPage: page,
                limit,
                totalRequests,

                totalPages: Math.ceil(
                    totalRequests / limit
                ),

                hasNextPage:
                    page * limit < totalRequests,

                hasPreviousPage: page > 1
            }
        });

    } catch (error) {
        console.error(
            "Get incoming requests error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve incoming requests"
        });
    }
};

// ---------------- GET OUTGOING REQUESTS ----------------

const getOutgoingRequests = async (req, res) => {
    try {
        const { status } = req.query;

        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;

        const skip = (page - 1) * limit;

        const filter = {
            sender: req.user._id
        };

        if (status) {
            filter.status = status;
        }

        const [requests, totalRequests] =
            await Promise.all([
                messageRequestModel.find(filter)
                    .populate("sender", USER_FIELDS)
                    .populate("receiver", USER_FIELDS)
                    .sort({
                        updatedAt: -1,
                        _id: -1
                    })
                    .skip(skip)
                    .limit(limit)
                    .lean(),

                messageRequestModel.countDocuments(
                    filter
                )
            ]);

        return res.status(200).json({
            success: true,
            requests,

            pagination: {
                currentPage: page,
                limit,
                totalRequests,

                totalPages: Math.ceil(
                    totalRequests / limit
                ),

                hasNextPage:
                    page * limit < totalRequests,

                hasPreviousPage: page > 1
            }
        });

    } catch (error) {
        console.error(
            "Get outgoing requests error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve outgoing requests"
        });
    }
};

// ---------------- ACCEPT MESSAGE REQUEST ----------------

const acceptMessageRequest = async (req, res) => {
    let session;

    try {
        const { id } = req.params;

        session = await mongoose.startSession();

        let result;

        await session.withTransaction(async () => {
            const request =
                await messageRequestModel.findById(id)
                    .session(session);

            if (!request) {
                result = {
                    statusCode: 404,
                    success: false,
                    message: "Message request not found"
                };

                return;
            }

            if (!request.receiver.equals(req.user._id)) {
                result = {
                    statusCode: 403,
                    success: false,
                    message: "Only the receiver can accept this request"
                };

                return;
            }

            if (request.status !== "pending") {
                result = {
                    statusCode: 409,
                    success: false,
                    message: `Request is already ${request.status}`
                };

                return;
            }

            // Verify that both users are active

            const activeUsers =
                await userModel.countDocuments({
                    _id: {
                        $in: [
                            request.sender,
                            request.receiver
                        ]
                    },

                    isActive: true,
                    role: "student"
                }).session(session);

            if (activeUsers !== 2) {
                result = {
                    statusCode: 403,
                    success: false,
                    message: "One or more users are unavailable"
                };

                return;
            }

            // Create conversation

            const conversation =
                await conversationModel.findOneAndUpdate(
                    {
                        pairKey: request.pairKey
                    },

                    {
                        $setOnInsert: {
                            pairKey: request.pairKey,

                            participants: [
                                request.sender,
                                request.receiver
                            ],

                            lastMessage: null,
                            lastMessageAt: null
                        }
                    },

                    {
                        upsert: true,
                        new: true,
                        runValidators: true,
                        session
                    }
                );

            // Update request status

            request.status = "accepted";
            request.respondedAt = new Date();

            await request.save({
                session
            });

            result = {
                statusCode: 200,
                success: true,
                message: "Message request accepted successfully",
                requestId: request._id,
                status: request.status,
                conversationId: conversation._id
            };
        });

        const { statusCode, ...response } = result;

        return res.status(statusCode).json(response);

    } catch (error) {
        console.error(
            "Accept message request error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to accept message request"
        });

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// ---------------- REJECT MESSAGE REQUEST ----------------

const rejectMessageRequest = async (req, res) => {
    try {
        const { id } = req.params;

        const request =
            await messageRequestModel.findById(id);

        if (!request) {
            return res.status(404).json({
                success: false,
                message: "Message request not found"
            });
        }

        if (!request.receiver.equals(req.user._id)) {
            return res.status(403).json({
                success: false,
                message: "Only the receiver can reject this request"
            });
        }

        if (request.status !== "pending") {
            return res.status(409).json({
                success: false,
                message: `Request is already ${request.status}`
            });
        }

        const updatedRequest =
            await messageRequestModel.findOneAndUpdate(
                {
                    _id: id,
                    receiver: req.user._id,
                    status: "pending"
                },

                {
                    $set: {
                        status: "rejected",
                        respondedAt: new Date()
                    }
                },

                {
                    new: true
                }
            );

        if (!updatedRequest) {
            return res.status(409).json({
                success: false,
                message: "Request status has already changed"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Message request rejected successfully",
            requestId: updatedRequest._id,
            status: updatedRequest.status
        });

    } catch (error) {
        console.error(
            "Reject message request error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to reject message request"
        });
    }
};

// ---------------- CANCEL MESSAGE REQUEST ----------------

const cancelMessageRequest = async (req, res) => {
    try {
        const { id } = req.params;

        const request =
            await messageRequestModel.findById(id);

        if (!request) {
            return res.status(404).json({
                success: false,
                message: "Message request not found"
            });
        }

        if (!request.sender.equals(req.user._id)) {
            return res.status(403).json({
                success: false,
                message: "Only the sender can cancel this request"
            });
        }

        if (request.status !== "pending") {
            return res.status(409).json({
                success: false,
                message: "Only pending requests can be cancelled"
            });
        }

        const updatedRequest =
            await messageRequestModel.findOneAndUpdate(
                {
                    _id: id,
                    sender: req.user._id,
                    status: "pending"
                },

                {
                    $set: {
                        status: "cancelled",
                        respondedAt: new Date()
                    }
                },

                {
                    new: true
                }
            );

        if (!updatedRequest) {
            return res.status(409).json({
                success: false,
                message: "Request status has already changed"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Message request cancelled successfully",
            requestId: updatedRequest._id,
            status: updatedRequest.status
        });

    } catch (error) {
        console.error(
            "Cancel message request error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to cancel message request"
        });
    }
};

// ---------------- GET CONNECTION STATUS ----------------

const getConnectionStatus = async (req, res) => {
    try {
        const { userId } = req.params;

        if (req.user._id.toString() === userId.toLowerCase()) {
            return res.status(400).json({
                success: false,
                message: "Cannot check connection status with yourself"
            });
        }

        const user =
            await userModel.findOne({
                _id: userId,
                isActive: true,
                role: "student"
            }).select("allowMessageRequests");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const pairKey = generatePairKey(
            req.user._id,
            user._id
        );

        const [request, conversation] =
            await Promise.all([
                messageRequestModel.findOne({
                    pairKey
                }).select(
                    "sender receiver status"
                ),

                conversationModel.findOne({
                    pairKey
                }).select("_id")
            ]);

        const isStudent =
            req.user.role === "student";

        if (conversation) {
            return res.status(200).json({
                success: true,
                status: "accepted",
                direction: null,

                requestId:
                    request?._id || null,

                conversationId:
                    conversation._id,

                canMessage: isStudent,
                canSendRequest: false
            });
        }

        if (!request) {
            return res.status(200).json({
                success: true,
                status: "none",
                direction: null,
                requestId: null,
                conversationId: null,
                canMessage: false,

                canSendRequest:
                    isStudent &&
                    user.allowMessageRequests
            });
        }

        const direction =
            request.sender.equals(req.user._id)
                ? "outgoing"
                : "incoming";

        return res.status(200).json({
            success: true,
            status: request.status,
            direction,
            requestId: request._id,
            conversationId: null,
            canMessage: false,

            canSendRequest:
                isStudent &&
                request.status === "cancelled" &&
                user.allowMessageRequests
        });

    } catch (error) {
        console.error(
            "Get connection status error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve connection status"
        });
    }
};

// ---------------- GET REQUEST COUNTS ----------------

const getRequestCounts = async (req, res) => {
    try {
        const [incomingCount, outgoingCount] =
            await Promise.all([
                messageRequestModel.countDocuments({
                    receiver: req.user._id,
                    status: "pending"
                }),

                messageRequestModel.countDocuments({
                    sender: req.user._id,
                    status: "pending"
                })
            ]);

        return res.status(200).json({
            success: true,
            incomingCount,
            outgoingCount
        });

    } catch (error) {
        console.error(
            "Get request counts error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve request counts"
        });
    }
};

module.exports = {
    sendMessageRequest,
    getIncomingRequests,
    getOutgoingRequests,
    acceptMessageRequest,
    rejectMessageRequest,
    cancelMessageRequest,
    getConnectionStatus,
    getRequestCounts
};