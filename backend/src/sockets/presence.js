const conversationModel =
    require("../models/conversation.model");

const onlineUsers = new Map();

// ---------------- ADD ONLINE USER ----------------

const addOnlineUser = (userId, socketId) => {
    userId = userId.toString();

    const wasOffline = !onlineUsers.has(userId);

    if (wasOffline) {
        onlineUsers.set(
            userId,
            new Set()
        );
    }

    onlineUsers.get(userId).add(socketId);

    return wasOffline;
};

// ---------------- REMOVE ONLINE USER ----------------

const removeOnlineUser = (userId, socketId) => {
    userId = userId.toString();

    const sockets = onlineUsers.get(userId);

    if (!sockets) {
        return false;
    }

    sockets.delete(socketId);

    if (sockets.size === 0) {
        onlineUsers.delete(userId);

        return true;
    }

    return false;
};

// ---------------- CHECK ONLINE STATUS ----------------

const isUserOnline = (userId) => {
    return onlineUsers.has(
        userId.toString()
    );
};

// ---------------- GET CONNECTED USERS ----------------

const getConnectedUserIds = async (userId) => {
    const conversations =
        await conversationModel.find({
            participants: userId
        })
        .select("participants")
        .lean();

    const connectedUsers = new Set();

    for (const conversation of conversations) {
        for (const participant of conversation.participants) {
            if (
                participant.toString() !==
                userId.toString()
            ) {
                connectedUsers.add(
                    participant.toString()
                );
            }
        }
    }

    return [...connectedUsers];
};

// ---------------- BROADCAST PRESENCE ----------------

const broadcastPresence = async (
    io,
    userId,
    isOnline
) => {
    try {
        const connectedUsers =
            await getConnectedUserIds(userId);

        // Ensure presence has not changed during the query

        if (isUserOnline(userId) !== isOnline) {
            return;
        }

        const event = isOnline
            ? "user:online"
            : "user:offline";

        for (const connectedUserId of connectedUsers) {
            io.to(
                `user:${connectedUserId}`
            ).emit(event, {
                userId: userId.toString(),
                isOnline
            });
        }

    } catch (error) {
        console.error(
            "Broadcast presence error:",
            error.message
        );
    }
};

module.exports = {
    addOnlineUser,
    removeOnlineUser,
    isUserOnline,
    getConnectedUserIds,
    broadcastPresence
};