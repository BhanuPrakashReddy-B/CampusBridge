const mongoose = require("mongoose");

const voteSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        value: {
            type: Number,
            enum: [-1, 1],
            required: true
        }
    },
    {
        _id: false
    }
);

module.exports = voteSchema;