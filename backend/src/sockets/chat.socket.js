const mongoose = require("mongoose");

const conversationModel =
    require("../models/conversation.model");

const userModel =
    require("../models/user.model");

const {
    isUserOnline,
    getConnectedUserIds
} = require("./presence");

const TYPING_TIMEOUT = 5000;

// ---------------- GET AUTHORIZED CONVERSATION ----------------

const getAuthorizedConversation = async (
    conversationId,
    userId
) => {
    if (
        typeof conversationId !== "string" ||
        !mongoose.isObjectIdOrHexString(conversationId)
    ) {
        return null;
    }

    const conversation =
        await conversationModel.findOne({
            _id: conversationId,
            participants: userId
        }).select("participants");

    if (!conversation) {
        return null;
    }

    const activeUsers =
        await userModel.countDocuments({
            _id: {
                $in: conversation.participants
            },

            isActive: true,
            role: "student"
        });

    if (activeUsers !== 2) {
        return null;
    }

    return conversation;
};

// ---------------- REGISTER CHAT EVENTS ----------------

const registerChatEvents = (io, socket) => {
    const userId = socket.user._id.toString();

    const typingConversations = new Map();

    let eventCount = 0;
    let windowStart = Date.now();

    // ---------------- SOCKET EVENT LIMITER ----------------

    socket.use((packet, next) => {
        const now = Date.now();

        if (now - windowStart >= 10000) {
            eventCount = 0;
            windowStart = now;
        }

        eventCount++;

        if (eventCount > 50) {
            return next(
                new Error("Too many socket events")
            );
        }

        if (now >= socket.data.tokenExpiresAt) {
            socket.disconnect(true);

            return next(
                new Error("Access token expired")
            );
        }

        next();
    });

    // ---------------- CLEAR TYPING STATUS ----------------

    const clearTyping = (conversationId) => {
        const typing =
            typingConversations.get(conversationId);

        if (!typing) {
            return;
        }

        clearTimeout(typing.timer);

        typingConversations.delete(conversationId);

        io.to(
            `user:${typing.receiverId}`
        ).emit("typing:stop", {
            conversationId,
            userId,
            socketId: socket.id
        });
    };

    // ---------------- START TYPING ----------------

    socket.on(
        "typing:start",
        async (data, callback) => {
            const reply =
                typeof callback === "function"
                    ? callback
                    : () => {};

            try {
                const conversationId =
                    data?.conversationId;

                const conversation =
                    await getAuthorizedConversation(
                        conversationId,
                        userId
                    );

                if (!conversation) {
                    return reply({
                        success: false,
                        message: "Conversation not found"
                    });
                }

                if (!socket.connected) {
                    return;
                }

                const id =
                    conversation._id.toString();

                const receiverId =
                    conversation.participants.find(
                        participant =>
                            participant.toString() !== userId
                    ).toString();

                const existingTyping =
                    typingConversations.get(id);

                if (existingTyping) {
                    clearTimeout(
                        existingTyping.timer
                    );
                } else {
                    io.to(
                        `user:${receiverId}`
                    ).emit("typing:start", {
                        conversationId: id,
                        userId,
                        socketId: socket.id
                    });
                }

                const timer = setTimeout(() => {
                    clearTyping(id);
                }, TYPING_TIMEOUT);

                typingConversations.set(id, {
                    receiverId,
                    timer
                });

                reply({
                    success: true
                });

            } catch (error) {
                console.error(
                    "Typing start error:",
                    error.message
                );

                reply({
                    success: false,
                    message: "Unable to update typing status"
                });
            }
        }
    );

    // ---------------- STOP TYPING ----------------

    socket.on(
        "typing:stop",
        (data, callback) => {
            const reply =
                typeof callback === "function"
                    ? callback
                    : () => {};

            const conversationId =
                data?.conversationId;

            if (
                typeof conversationId !== "string" ||
                !mongoose.isObjectIdOrHexString(conversationId)
            ) {
                return reply({
                    success: false,
                    message: "Invalid conversation ID"
                });
            }

            clearTyping(
                conversationId.toLowerCase()
            );

            reply({
                success: true
            });
        }
    );

    // ---------------- GET ONLINE CONTACTS ----------------

    socket.on(
        "presence:get",
        async (callback) => {
            if (typeof callback !== "function") {
                return;
            }

            try {
                const connectedUsers =
                    await getConnectedUserIds(
                        userId
                    );

                const onlineContacts =
                    connectedUsers.filter(
                        id => isUserOnline(id)
                    );

                callback({
                    success: true,
                    onlineUsers: onlineContacts
                });

            } catch (error) {
                console.error(
                    "Get online contacts error:",
                    error.message
                );

                callback({
                    success: false,
                    message: "Unable to retrieve online contacts"
                });
            }
        }
    );

    // ---------------- SOCKET ERRORS ----------------

    socket.on("error", (error) => {
        socket.emit("socket:error", {
            message: error.message
        });
    });

    // ---------------- DISCONNECT CLEANUP ----------------

    socket.on("disconnect", () => {
        for (const conversationId of typingConversations.keys()) {
            clearTyping(conversationId);
        }
    });
};

module.exports = registerChatEvents;