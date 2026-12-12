const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

router.get("/", (req, res) => {
    const isConnected = mongoose.connection.readyState === 1;

    return res.status(isConnected ? 200 : 503).json({
        success: isConnected,
        message: "CampusBridge API",
        status: isConnected ? "healthy" : "unavailable",
        database: isConnected ? "connected" : "disconnected",
        uptime: process.uptime(),
        timestamp: new Date().toISOString()
    });
});

module.exports = router;