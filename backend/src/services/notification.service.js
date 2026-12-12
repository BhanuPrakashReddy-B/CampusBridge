const notificationModel =
    require("../models/notification.model");

const userModel =
    require("../models/user.model");

const SENDER_FIELDS =
    "name username avatar";

// ---------------- CREATE NOTIFICATION ----------------

const createNotification = async (io, data) => {
    try {
        const {
            recipient,
            sender,
            type,
            message,
            referenceId,
            referenceType,
            eventId
        } = data;

        if (!recipient || !sender) {
            return null;
        }

        // Prevent self-notifications

        if (
            recipient.toString() ===
            sender.toString()
        ) {
            return null;
        }

        // Verify that the recipient is active

        const activeRecipient =
            await userModel.exists({
                _id: recipient,
                isActive: true
            });

        if (!activeRecipient) {
            return null;
        }

        // Generate unique notification identity

        const deduplicationKey = [
            type,
            recipient.toString(),
            sender.toString(),
            referenceId.toString(),
            eventId?.toString() || ""
        ].join(":");

        // Save notification

        const notification =
            await notificationModel.create({
                recipient,
                sender,
                type,
                message,
                referenceId,
                referenceType,
                deduplicationKey
            });

        await notification.populate(
            "sender",
            SENDER_FIELDS
        );

        const notificationData =
            notification.toObject();

        delete notificationData.deduplicationKey;
        delete notificationData.__v;

        // Deliver real-time notification

        if (io) {
            io.to(
                `user:${recipient.toString()}`
            ).emit(
                "notification:new",
                notificationData
            );
        }

        return notificationData;

    } catch (error) {
        // Ignore duplicate notifications

        if (error.code === 11000) {
            return null;
        }

        console.error(
            "Create notification error:",
            error.message
        );

        return null;
    }
};

module.exports = {
    createNotification
};