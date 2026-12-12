const jwt = require("jsonwebtoken");

const userModel = require("../models/user.model");

// ---------------- SOCKET AUTHENTICATION ----------------

const socketAuth = async (socket, next) => {
    try {
        const token = socket.handshake.auth?.token;

        if (!token || typeof token !== "string") {
            return next(
                new Error("Access token is required")
            );
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_ACCESS_SECRET
        );

        const user = await userModel.findById(
            decoded.id
        ).select("name username role isActive");

        if (!user) {
            return next(
                new Error("User not found")
            );
        }

        if (!user.isActive) {
            return next(
                new Error("Account is inactive")
            );
        }

        if (user.role !== "student") {
            return next(
                new Error("Socket chat is only available to students")
            );
        }

        socket.user = user;

        socket.data.tokenExpiresAt =
            decoded.exp * 1000;

        next();

    } catch (error) {
        if (error.name === "TokenExpiredError") {
            return next(
                new Error("Access token expired")
            );
        }

        if (error.name === "JsonWebTokenError") {
            return next(
                new Error("Invalid access token")
            );
        }

        console.error(
            "Socket authentication error:",
            error.message
        );

        next(
            new Error("Socket authentication failed")
        );
    }
};

module.exports = socketAuth;