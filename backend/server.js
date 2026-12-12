require("dotenv").config();

const http = require("http");

const app = require("./src/app");

const connectDB =
    require("./src/config/db");

const initializeSocket =
    require("./src/sockets");

const PORT = process.env.PORT || 5000;

// ---------------- CREATE HTTP SERVER ----------------

const server = http.createServer(app);

// ---------------- INITIALIZE SOCKET.IO ----------------

const io = initializeSocket(server);

// Make Socket.IO accessible inside Express

app.set("io", io);

// ---------------- START SERVER ----------------

const startServer = async () => {
    try {
        await connectDB();

        server.listen(PORT, () => {
            console.log(
                `Server running on port ${PORT}`
            );

            console.log(
                "Socket.IO server initialized"
            );
        });

    } catch (error) {
        console.error(
            "Server startup error:",
            error.message
        );

        process.exit(1);
    }
};

startServer();