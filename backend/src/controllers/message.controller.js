const mongoose = require("mongoose");

const conversationModel =
    require("../models/conversation.model");

const messageModel =
    require("../models/message.model");

const userModel =
    require("../models/user.model");

const SENDER_FIELDS =
    "name username avatar";

// ---------------- SEND MESSAGE ----------------

const sendMessage = async (req, res) => {
    let session;

    try {
        const { id } = req.params;
        const { content } = req.body;

        const userId = req.user._id;

        session = await mongoose.startSession();

        let result;

        await session.withTransaction(async () => {
            const conversation =
                await conversationModel.findOne({
                    _id: id,
                    participants: userId
                }).session(session);

            if (!conversation) {
                result = {
                    statusCode: 404,
                    success: false,
                    message: "Conversation not found"
                };

                return;
            }

            // Find the other participant

            const receiverId =
                conversation.participants.find(
                    (participant) =>
                        !participant.equals(userId)
                );

            const receiver =
                await userModel.exists({
                    _id: receiverId,
                    isActive: true,
                    role: "student"
                }).session(session);

            if (
                !receiver ||
                req.user.role !== "student"
            ) {
                result = {
                    statusCode: 403,
                    success: false,
                    message: "Messaging is unavailable"
                };

                return;
            }

            // Create message

            const [message] =
                await messageModel.create(
                    [
                        {
                            conversation: conversation._id,
                            sender: userId,
                            content
                        }
                    ],

                    {
                        session
                    }
                );

            // Update conversation

            conversation.lastMessage = message._id;
            conversation.lastMessageAt =
                message.createdAt;

            await conversation.save({
                session
            });

            await message.populate({
                path: "sender",
                select: SENDER_FIELDS,
                options: {
                    session
                }
            });

            result = {
                statusCode: 201,
                success: true,
                message: "Message sent successfully",
                data: message
            };
        });

        const { statusCode, ...response } = result;

        return res.status(statusCode).json(response);

    } catch (error) {
        console.error(
            "Send message error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to send message"
        });

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// ---------------- GET MESSAGE HISTORY ----------------

const getMessages = async (req, res) => {
    try {
        const { id } = req.params;
        const { before } = req.query;

        const limit = Number(req.query.limit) || 30;

        const conversation =
            await conversationModel.exists({
                _id: id,
                participants: req.user._id
            });

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found"
            });
        }

        const filter = {
            conversation: id
        };

        // Retrieve messages older than the cursor

        if (before) {
            const cursor =
                await messageModel.findOne({
                    _id: before,
                    conversation: id
                }).select("createdAt");

            if (!cursor) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid message cursor"
                });
            }

            filter.$or = [
                {
                    createdAt: {
                        $lt: cursor.createdAt
                    }
                },

                {
                    createdAt: cursor.createdAt,

                    _id: {
                        $lt: cursor._id
                    }
                }
            ];
        }

        const messages =
            await messageModel.find(filter)
                .populate(
                    "sender",
                    SENDER_FIELDS
                )
                .sort({
                    createdAt: -1,
                    _id: -1
                })
                .limit(limit + 1)
                .lean();

        const hasMore = messages.length > limit;

        if (hasMore) {
            messages.pop();
        }

        const nextCursor =
            hasMore && messages.length > 0
                ? messages[messages.length - 1]._id
                : null;

        // Display oldest to newest in the chat

        messages.reverse();

        return res.status(200).json({
            success: true,
            messages,

            pagination: {
                limit,
                hasMore,
                nextCursor
            }
        });

    } catch (error) {
        console.error(
            "Get messages error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve messages"
        });
    }
};

// ---------------- MARK MESSAGES AS READ ----------------

const markMessagesAsRead = async (req, res) => {
    try {
        const { id } = req.params;
        const { messageId } = req.body;

        const userId = req.user._id;

        const conversation =
            await conversationModel.exists({
                _id: id,
                participants: userId
            });

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found"
            });
        }

        // Identify the latest message displayed to the user

        const lastReadMessage =
            await messageModel.findOne({
                _id: messageId,
                conversation: id
            }).select("createdAt");

        if (!lastReadMessage) {
            return res.status(400).json({
                success: false,
                message: "Invalid last read message"
            });
        }

        const readAt = new Date();

        const result =
            await messageModel.updateMany(
                {
                    conversation: id,

                    sender: {
                        $ne: userId
                    },

                    isRead: false,
                    isDeleted: false,

                    $or: [
                        {
                            createdAt: {
                                $lt: lastReadMessage.createdAt
                            }
                        },

                        {
                            createdAt: lastReadMessage.createdAt,

                            _id: {
                                $lte: lastReadMessage._id
                            }
                        }
                    ]
                },

                {
                    $set: {
                        isRead: true,
                        readAt
                    }
                },

                {
                    timestamps: false
                }
            );

        return res.status(200).json({
            success: true,
            message: "Messages marked as read",

            modifiedCount:
                result.modifiedCount,

            lastReadMessageId:
                lastReadMessage._id,

            readAt
        });

    } catch (error) {
        console.error(
            "Mark messages as read error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to mark messages as read"
        });
    }
};

// ---------------- DELETE MESSAGE ----------------

const deleteMessage = async (req, res) => {
    try {
        const { id, messageId } = req.params;

        const userId = req.user._id;

        const conversation =
            await conversationModel.exists({
                _id: id,
                participants: userId
            });

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found"
            });
        }

        const message =
            await messageModel.findOne({
                _id: messageId,
                conversation: id
            });

        if (!message) {
            return res.status(404).json({
                success: false,
                message: "Message not found"
            });
        }

        if (!message.sender.equals(userId)) {
            return res.status(403).json({
                success: false,
                message: "You can only delete your own messages"
            });
        }

        if (message.isDeleted) {
            return res.status(200).json({
                success: true,
                message: "Message is already deleted",
                messageId: message._id
            });
        }

        const deletedMessage =
            await messageModel.findOneAndUpdate(
                {
                    _id: messageId,
                    conversation: id,
                    sender: userId,
                    isDeleted: false
                },

                {
                    $set: {
                        content: "This message was deleted.",
                        isDeleted: true,
                        deletedAt: new Date()
                    }
                },

                {
                    new: true,
                    runValidators: true
                }
            ).populate(
                "sender",
                SENDER_FIELDS
            );

        if (!deletedMessage) {
            return res.status(409).json({
                success: false,
                message: "Message status has changed"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Message deleted successfully",
            data: deletedMessage
        });

    } catch (error) {
        console.error(
            "Delete message error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to delete message"
        });
    }
};

module.exports = {
    sendMessage,
    getMessages,
    markMessagesAsRead,
    deleteMessage
};