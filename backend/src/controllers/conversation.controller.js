const conversationModel =
    require("../models/conversation.model");

const messageModel =
    require("../models/message.model");

const USER_FIELDS =
    "name username avatar department graduationYear " +
    "isVerified isActive";

// ---------------- FORMAT CONVERSATION ----------------

const formatConversation = (
    conversation,
    userId,
    unreadCount = 0
) => {
    const data =
        typeof conversation.toObject === "function"
            ? conversation.toObject()
            : { ...conversation };

    const otherUser = data.participants.find(
        (participant) =>
            participant &&
            participant._id.toString() !==
                userId.toString()
    );

    return {
        _id: data._id,
        otherUser: otherUser || null,
        lastMessage: data.lastMessage,
        lastMessageAt: data.lastMessageAt,
        unreadCount,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt
    };
};

// ---------------- GET ALL CONVERSATIONS ----------------

const getConversations = async (req, res) => {
    try {
        const userId = req.user._id;

        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 20;

        const skip = (page - 1) * limit;

        const filter = {
            participants: userId
        };

        const [conversations, totalConversations] =
            await Promise.all([
                conversationModel.find(filter)
                    .populate(
                        "participants",
                        USER_FIELDS
                    )
                    .populate(
                        "lastMessage",
                        "sender content isRead isDeleted createdAt"
                    )
                    .sort({
                        lastMessageAt: -1,
                        createdAt: -1,
                        _id: -1
                    })
                    .skip(skip)
                    .limit(limit)
                    .lean(),

                conversationModel.countDocuments(
                    filter
                )
            ]);

        const conversationIds = conversations.map(
            (conversation) => conversation._id
        );

        // Count unread messages for each conversation

        const unreadMessages =
            await messageModel.aggregate([
                {
                    $match: {
                        conversation: {
                            $in: conversationIds
                        },

                        sender: {
                            $ne: userId
                        },

                        isRead: false,
                        isDeleted: false
                    }
                },

                {
                    $group: {
                        _id: "$conversation",

                        count: {
                            $sum: 1
                        }
                    }
                }
            ]);

        const unreadMap = new Map();

        for (const item of unreadMessages) {
            unreadMap.set(
                item._id.toString(),
                item.count
            );
        }

        const formattedConversations =
            conversations.map((conversation) => {
                const unreadCount =
                    unreadMap.get(
                        conversation._id.toString()
                    ) || 0;

                return formatConversation(
                    conversation,
                    userId,
                    unreadCount
                );
            });

        return res.status(200).json({
            success: true,
            conversations: formattedConversations,

            pagination: {
                currentPage: page,
                limit,
                totalConversations,

                totalPages: Math.ceil(
                    totalConversations / limit
                ),

                hasNextPage:
                    page * limit < totalConversations,

                hasPreviousPage: page > 1
            }
        });

    } catch (error) {
        console.error(
            "Get conversations error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve conversations"
        });
    }
};

// ---------------- GET SINGLE CONVERSATION ----------------

const getConversationById = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user._id;

        const conversation =
            await conversationModel.findOne({
                _id: id,
                participants: userId
            })
            .populate(
                "participants",
                USER_FIELDS
            )
            .populate(
                "lastMessage",
                "sender content isRead isDeleted createdAt"
            );

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found"
            });
        }

        const unreadCount =
            await messageModel.countDocuments({
                conversation: id,

                sender: {
                    $ne: userId
                },

                isRead: false,
                isDeleted: false
            });

        return res.status(200).json({
            success: true,

            conversation: formatConversation(
                conversation,
                userId,
                unreadCount
            )
        });

    } catch (error) {
        console.error(
            "Get conversation error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve conversation"
        });
    }
};

// ---------------- GET TOTAL UNREAD COUNT ----------------

const getUnreadCount = async (req, res) => {
    try {
        const userId = req.user._id;

        const conversationIds =
            await conversationModel.distinct(
                "_id",
                {
                    participants: userId
                }
            );

        const unreadCount =
            await messageModel.countDocuments({
                conversation: {
                    $in: conversationIds
                },

                sender: {
                    $ne: userId
                },

                isRead: false,
                isDeleted: false
            });

        return res.status(200).json({
            success: true,
            unreadCount
        });

    } catch (error) {
        console.error(
            "Get unread count error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve unread message count"
        });
    }
};

module.exports = {
    getConversations,
    getConversationById,
    getUnreadCount
};