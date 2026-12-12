const mongoose = require("mongoose");
const { randomUUID } = require("crypto");

const aiConversationModel = require("../models/aiConversation.model");
const aiMessageModel = require("../models/aiMessage.model");

const {
    checkChatbotStatus,
    generateChatbotAnswer
} = require("../services/chatbot.service");

const MAX_HISTORY_MESSAGES = 10;

const AI_SERVICE_TIMEOUT_MS = Number(
    process.env.AI_SERVICE_TIMEOUT_MS || 180000
);

const GENERATION_LOCK_MS = AI_SERVICE_TIMEOUT_MS + 60000;


// ---------------- AVAILABLE CONVERSATION FILTER ----------------

const availableConversationFilter = () => ({
    $or: [
        { generationId: null },
        { generationExpiresAt: { $lte: new Date() } }
    ]
});


// ---------------- GENERATE CONVERSATION TITLE ----------------

const generateConversationTitle = (question) => {
    const title = question.replace(/\s+/g, " ").trim();

    if (title.length <= 60) {
        return title;
    }

    return `${title.slice(0, 57)}...`;
};


// ---------------- CHATBOT STATUS ----------------

const getChatbotStatus = async (req, res) => {
    try {
        const result = await checkChatbotStatus();

        return res.status(200).json({
            success: true,
            message: "AI chatbot is available",
            data: result.data
        });

    } catch (error) {
        return res.status(503).json({
            success: false,
            message: "AI chatbot is temporarily unavailable"
        });
    }
};


// ---------------- CREATE CONVERSATION ----------------

const createConversation = async (req, res) => {
    try {
        const { title } = req.body || {};

        const conversation = await aiConversationModel.create({
            user: req.user._id,
            title: title || "New Chat"
        });

        const result = conversation.toObject();

        delete result.generationId;
        delete result.generationExpiresAt;

        return res.status(201).json({
            success: true,
            message: "Conversation created successfully",
            conversation: result
        });

    } catch (error) {
        console.error("Create AI conversation:", error.name);

        return res.status(500).json({
            success: false,
            message: "Unable to create conversation"
        });
    }
};


// ---------------- GET CONVERSATIONS ----------------

const getConversations = async (req, res) => {
    try {
        const page = Number(req.query.page || 1);
        const limit = Number(req.query.limit || 20);

        const filter = {
            user: req.user._id
        };

        const [conversations, total] = await Promise.all([
            aiConversationModel.find(filter)
                .sort({ lastMessageAt: -1, _id: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),

            aiConversationModel.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            conversations,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
                hasMore: page * limit < total
            }
        });

    } catch (error) {
        console.error("Get AI conversations:", error.name);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve conversations"
        });
    }
};


// ---------------- GET SINGLE CONVERSATION ----------------

const getConversation = async (req, res) => {
    try {
        const conversation = await aiConversationModel.findOne({
            _id: req.params.id,
            user: req.user._id
        }).lean();

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found"
            });
        }

        return res.status(200).json({
            success: true,
            conversation
        });

    } catch (error) {
        console.error("Get AI conversation:", error.name);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve conversation"
        });
    }
};


// ---------------- RENAME CONVERSATION ----------------

const renameConversation = async (req, res) => {
    try {
        const { title } = req.body;

        const conversation = await aiConversationModel.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.user._id
            },
            {
                $set: { title }
            },
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Conversation renamed successfully",
            conversation
        });

    } catch (error) {
        console.error("Rename AI conversation:", error.name);

        return res.status(500).json({
            success: false,
            message: "Unable to rename conversation"
        });
    }
};


// ---------------- GET CONVERSATION MESSAGES ----------------

const getMessages = async (req, res) => {
    try {
        const conversation = await aiConversationModel.findOne({
            _id: req.params.id,
            user: req.user._id
        }).lean();

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found"
            });
        }

        const limit = Number(req.query.limit || 30);
        const before = req.query.before;

        const filter = {
            conversation: conversation._id
        };

        if (before) {
            filter.sequence = {
                $lt: Number(before)
            };
        }

        const records = await aiMessageModel.find(filter)
            .sort({ sequence: -1 })
            .limit(limit + 1)
            .lean();

        const hasMore = records.length > limit;

        const messages = records
            .slice(0, limit)
            .reverse();

        const nextCursor = hasMore && messages.length
            ? messages[0].sequence
            : null;

        return res.status(200).json({
            success: true,
            conversation,
            messages,
            pagination: {
                limit,
                hasMore,
                nextCursor
            }
        });

    } catch (error) {
        console.error("Get AI messages:", error.name);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve messages"
        });
    }
};


// ---------------- SEND MESSAGE ----------------

const sendMessage = async (req, res) => {
    const conversationId = req.params.id;
    const userId = req.user._id;
    const { question } = req.body;

    const generationId = randomUUID();

    let lockAcquired = false;
    let session;

    try {
        // Acquire a temporary generation lock.

        const conversation = await aiConversationModel.findOneAndUpdate(
            {
                _id: conversationId,
                user: userId,
                ...availableConversationFilter()
            },
            {
                $set: {
                    generationId,
                    generationExpiresAt: new Date(
                        Date.now() + GENERATION_LOCK_MS
                    )
                }
            },
            {
                returnDocument: "after"
            }
        );

        if (!conversation) {
            const exists = await aiConversationModel.exists({
                _id: conversationId,
                user: userId
            });

            return res.status(exists ? 409 : 404).json({
                success: false,
                message: exists
                    ? "An AI response is already being generated"
                    : "Conversation not found"
            });
        }

        lockAcquired = true;


        // Retrieve history from MongoDB, not the frontend.

        const recentMessages = await aiMessageModel.find({
            conversation: conversationId
        })
            .sort({ sequence: -1 })
            .limit(MAX_HISTORY_MESSAGES)
            .select("role content")
            .lean();

        recentMessages.reverse();


        // Call Python outside the MongoDB transaction.

        const answer = await generateChatbotAnswer(
            question,
            recentMessages
        );


        // Start MongoDB transaction.

        session = await mongoose.startSession();

        let userMessage;
        let assistantMessage;
        let updatedConversation;

        await session.withTransaction(async () => {

            // Verify that this request still owns the lock.

            const currentConversation = await aiConversationModel.findOne({
                _id: conversationId,
                user: userId,
                generationId,
                generationExpiresAt: { $gt: new Date() }
            }).session(session);

            if (!currentConversation) {
                const error = new Error("Generation lock expired");

                error.code = "GENERATION_LOCK_EXPIRED";

                throw error;
            }

            const nextSequence =
                currentConversation.messageCount + 1;


            // Save both messages atomically.
            // ordered: true is required when creating multiple
            // documents within a MongoDB session.

            const messages = await aiMessageModel.create(
                [
                    {
                        conversation: conversationId,
                        role: "user",
                        content: question,
                        sequence: nextSequence
                    },
                    {
                        conversation: conversationId,
                        role: "assistant",
                        sequence: nextSequence + 1,
                        ...answer
                    }
                ],
                {
                    session,
                    ordered: true
                }
            );

            userMessage = messages[0];
            assistantMessage = messages[1];


            // Update conversation information.

            const updates = {
                lastMessage: answer.content.slice(0, 200),
                lastMessageAt: new Date(),
                generationId: null,
                generationExpiresAt: null
            };


            // Automatically name the first conversation.

            if (
                currentConversation.messageCount === 0 &&
                currentConversation.title === "New Chat"
            ) {
                updates.title = generateConversationTitle(question);
            }

            updatedConversation = await aiConversationModel.findOneAndUpdate(
                {
                    _id: conversationId,
                    user: userId,
                    generationId
                },
                {
                    $set: updates,
                    $inc: {
                        messageCount: 2
                    }
                },
                {
                    returnDocument: "after",
                    runValidators: true,
                    session
                }
            );

            if (!updatedConversation) {
                throw new Error("Conversation update failed");
            }
        });

        return res.status(201).json({
            success: true,
            message: "AI response generated successfully",
            conversation: updatedConversation,
            userMessage,
            assistantMessage
        });

    } catch (error) {
        console.error("Send AI message:", error.name);
        console.error("Error message:", error.message);
        console.error("Error code:", error.code);
        console.error("Error stack:", error.stack);


        // Generation lock expired.

        if (error.code === "GENERATION_LOCK_EXPIRED") {
            return res.status(409).json({
                success: false,
                message: "Generation request expired. Please try again."
            });
        }


        // AI service timeout.

        if (
            error.code === "ECONNABORTED" ||
            error.code === "ETIMEDOUT"
        ) {
            return res.status(504).json({
                success: false,
                message: "AI response timed out. Please try again."
            });
        }


        // AI service rate limit.

        if (error.response?.status === 429) {
            return res.status(429).json({
                success: false,
                message: "AI request limit reached. Please try again later."
            });
        }


        // AI service unavailable or invalid response.

        if (
            error.isAxiosError ||
            error.code === "INVALID_AI_RESPONSE"
        ) {
            return res.status(503).json({
                success: false,
                message: "AI chatbot is temporarily unavailable"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to process your message"
        });

    } finally {

        // Close MongoDB session.

        if (session) {
            await session.endSession().catch(() => {});
        }


        // Release generation lock.

        if (lockAcquired) {
            try {
                // Never release another request's generation lock.

                await aiConversationModel.updateOne(
                    {
                        _id: conversationId,
                        user: userId,
                        generationId
                    },
                    {
                        $set: {
                            generationId: null,
                            generationExpiresAt: null
                        }
                    }
                );

            } catch (error) {
                console.error(
                    "Release AI generation lock:",
                    error.name
                );
            }
        }
    }
};


// ---------------- DELETE CONVERSATION ----------------

const deleteConversation = async (req, res) => {
    let session;

    try {
        session = await mongoose.startSession();

        let deletedConversation;
        let deletedMessages = 0;

        await session.withTransaction(async () => {

            deletedConversation = await aiConversationModel.findOneAndDelete(
                {
                    _id: req.params.id,
                    user: req.user._id,
                    ...availableConversationFilter()
                },
                { session }
            );

            if (!deletedConversation) {
                return;
            }

            const result = await aiMessageModel.deleteMany(
                {
                    conversation: deletedConversation._id
                },
                { session }
            );

            deletedMessages = result.deletedCount;
        });

        if (!deletedConversation) {
            const exists = await aiConversationModel.exists({
                _id: req.params.id,
                user: req.user._id
            });

            return res.status(exists ? 409 : 404).json({
                success: false,
                message: exists
                    ? "Cannot delete conversation during AI generation"
                    : "Conversation not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Conversation deleted successfully",
            deletedMessages
        });

    } catch (error) {
        console.error("Delete AI conversation:", error.name);

        return res.status(500).json({
            success: false,
            message: "Unable to delete conversation"
        });

    } finally {
        if (session) {
            await session.endSession().catch(() => {});
        }
    }
};


// ---------------- EXPORTS ----------------

module.exports = {
    getChatbotStatus,
    createConversation,
    getConversations,
    getConversation,
    renameConversation,
    getMessages,
    sendMessage,
    deleteConversation
};