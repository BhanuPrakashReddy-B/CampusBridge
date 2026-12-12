const { Server } = require("socket.io");

const socketAuth = require("./socketAuth");

const registerChatEvents =
    require("./chat.socket");

const {
    addOnlineUser,
    removeOnlineUser,
    broadcastPresence
} = require("./presence");

// ---------------- INITIALIZE SOCKET SERVER ----------------

const initializeSocket = (httpServer) => {
    const io = new Server(httpServer, {
        cors: {
            origin: process.env.CLIENT_URL,

            methods: [
                "GET",
                "POST"
            ],

            credentials: true
        },

        maxHttpBufferSize: 100 * 1024,

        allowRequest: (req, callback) => {
            const origin = req.headers.origin;

            const allowed =
                !origin ||
                origin === process.env.CLIENT_URL;

            callback(null, allowed);
        }
    });

    // ---------------- AUTHENTICATION ----------------

    io.use(socketAuth);

    // ---------------- CONNECTION ----------------

    io.on("connection", (socket) => {
        const userId =
            socket.user._id.toString();

        const username =
            socket.user.username;

        // Join private user room

        socket.join(`user:${userId}`);

        const becameOnline =
            addOnlineUser(
                userId,
                socket.id
            );

        console.log(
            `Socket connected: ${username} (${socket.id})`
        );

        registerChatEvents(io, socket);

        // Disconnect when access token expires

        const remainingTime = Math.max(
            0,
            socket.data.tokenExpiresAt - Date.now()
        );

        const expiryTimer = setTimeout(() => {
            socket.emit("auth:expired", {
                message: "Access token expired"
            });

            socket.disconnect(true);

        }, remainingTime);

        // ---------------- DISCONNECTION ----------------

        socket.on("disconnect", (reason) => {
            clearTimeout(expiryTimer);

            const becameOffline =
                removeOnlineUser(
                    userId,
                    socket.id
                );

            if (becameOffline) {
                broadcastPresence(
                    io,
                    userId,
                    false
                );
            }

            console.log(
                `Socket disconnected: ${username} (${reason})`
            );
        });

        // Broadcast only on first active socket

        if (becameOnline) {
            broadcastPresence(
                io,
                userId,
                true
            );
        }

        socket.emit("socket:ready", {
            success: true,
            userId,
            socketId: socket.id
        });
    });

    return io;
};

module.exports = initializeSocket;