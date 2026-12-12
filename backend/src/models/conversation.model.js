const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema(
    {
        participants: {
            type: [
                {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "User"
                }
            ],

            required: true,

            validate: {
                validator: function (participants) {
                    return (
                        participants.length === 2 &&
                        participants[0].toString() !==
                            participants[1].toString()
                    );
                },

                message:
                    "Conversation must contain two different users"
            }
        },

        pairKey: {
            type: String,
            required: true,
            unique: true
        },

        lastMessage: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Message",
            default: null
        },

        lastMessageAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// ---------------- INDEXES ----------------

conversationSchema.index({
    participants: 1,
    lastMessageAt: -1
});

const conversationModel = mongoose.model(
    "Conversation",
    conversationSchema
);

module.exports = conversationModel;