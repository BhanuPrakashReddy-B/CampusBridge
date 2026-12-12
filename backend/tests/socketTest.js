const { io } = require("socket.io-client");

const readline = require("readline");

const token = process.env.TEST_ACCESS_TOKEN;

const SERVER_URL =
    process.env.TEST_SERVER_URL ||
    "http://localhost:5000";

if (!token) {
    console.error(
        "TEST_ACCESS_TOKEN is required"
    );

    process.exit(1);
}

// ---------------- CONNECT SOCKET ----------------

const socket = io(SERVER_URL, {
    auth: {
        token
    },

    transports: [
        "websocket"
    ],

    reconnection: false
});

// ---------------- TERMINAL INTERFACE ----------------

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

// ---------------- SOCKET CONNECTION ----------------

socket.on("connect", () => {
    console.log(
        "\nConnected to Socket.IO"
    );

    console.log(
        "Socket ID:",
        socket.id
    );

    console.log(`
Available commands:

online
typing <conversationId>
stop <conversationId>
exit
    `);
});

// ---------------- SOCKET READY ----------------

socket.on("socket:ready", (data) => {
    console.log(
        "\nAuthenticated:",
        data
    );
});

// ---------------- LISTEN TO ALL EVENTS ----------------

socket.onAny((event, data) => {
    if (event === "socket:ready") {
        return;
    }

    console.log(
        `\nEvent: ${event}`
    );

    console.log(
        JSON.stringify(data, null, 2)
    );
});

// ---------------- CONNECTION ERROR ----------------

socket.on("connect_error", (error) => {
    console.error(
        "\nConnection failed:",
        error.message
    );

    rl.close();
    socket.disconnect();

    process.exitCode = 1;
});

// ---------------- DISCONNECTION ----------------

socket.on("disconnect", (reason) => {
    console.log(
        "\nDisconnected:",
        reason
    );

    rl.close();
});

// ---------------- TERMINAL COMMANDS ----------------

rl.on("line", (input) => {
    const [command, conversationId] =
        input.trim().split(/\s+/);

    if (command === "exit") {
        socket.disconnect();
        rl.close();

        return;
    }

    if (!socket.connected) {
        console.log(
            "Socket is not connected"
        );

        return;
    }

    if (command === "online") {
        socket.timeout(5000).emit(
            "presence:get",
            (error, response) => {
                console.log(
                    error?.message || response
                );
            }
        );

        return;
    }

    if (command === "typing") {
        socket.timeout(5000).emit(
            "typing:start",
            {
                conversationId
            },
            (error, response) => {
                console.log(
                    error?.message || response
                );
            }
        );

        return;
    }

    if (command === "stop") {
        socket.timeout(5000).emit(
            "typing:stop",
            {
                conversationId
            },
            (error, response) => {
                console.log(
                    error?.message || response
                );
            }
        );

        return;
    }

    console.log(
        "Unknown command"
    );
});

// ---------------- TERMINAL CLEANUP ----------------

rl.on("close", () => {
    socket.disconnect();
});

process.on("SIGINT", () => {
    socket.disconnect();
    rl.close();
});