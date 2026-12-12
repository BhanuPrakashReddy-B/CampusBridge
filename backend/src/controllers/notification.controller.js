const notificationModel =
    require("../models/notification.model");

const SENDER_FIELDS =
    "name username avatar";

// ---------------- GET ALL NOTIFICATIONS ----------------

const getNotifications = async (req, res) => {
    try {
        const {
            status,
            type
        } = req.query;

        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 20;

        const skip = (page - 1) * limit;

        const filter = {
            recipient: req.user._id
        };

        // Filter by read status

        if (status === "read") {
            filter.isRead = true;
        }

        if (status === "unread") {
            filter.isRead = false;
        }

        // Filter by notification type

        if (type) {
            filter.type = type;
        }

        const [
            notifications,
            totalNotifications,
            unreadCount
        ] = await Promise.all([
            notificationModel.find(filter)
                .populate(
                    "sender",
                    SENDER_FIELDS
                )
                .select("-__v")
                .sort({
                    createdAt: -1,
                    _id: -1
                })
                .skip(skip)
                .limit(limit)
                .lean(),

            notificationModel.countDocuments(
                filter
            ),

            notificationModel.countDocuments({
                recipient: req.user._id,
                isRead: false
            })
        ]);

        return res.status(200).json({
            success: true,
            notifications,
            unreadCount,

            pagination: {
                currentPage: page,
                limit,
                totalNotifications,

                totalPages: Math.ceil(
                    totalNotifications / limit
                ),

                hasNextPage:
                    page * limit < totalNotifications,

                hasPreviousPage: page > 1
            }
        });

    } catch (error) {
        console.error(
            "Get notifications error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve notifications"
        });
    }
};

// ---------------- GET UNREAD COUNT ----------------

const getUnreadCount = async (req, res) => {
    try {
        const unreadCount =
            await notificationModel.countDocuments({
                recipient: req.user._id,
                isRead: false
            });

        return res.status(200).json({
            success: true,
            unreadCount
        });

    } catch (error) {
        console.error(
            "Get unread notification count error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve unread count"
        });
    }
};

// ---------------- MARK NOTIFICATION AS READ ----------------

const markAsRead = async (req, res) => {
    try {
        const { id } = req.params;

        const notification =
            await notificationModel.findOneAndUpdate(
                {
                    _id: id,
                    recipient: req.user._id,
                    isRead: false
                },

                {
                    $set: {
                        isRead: true,
                        readAt: new Date()
                    }
                },

                {
                    new: true
                }
            ).populate(
                "sender",
                SENDER_FIELDS
            );

        if (!notification) {
            const existingNotification =
                await notificationModel.findOne({
                    _id: id,
                    recipient: req.user._id
                }).populate(
                    "sender",
                    SENDER_FIELDS
                );

            if (!existingNotification) {
                return res.status(404).json({
                    success: false,
                    message: "Notification not found"
                });
            }

            return res.status(200).json({
                success: true,
                message: "Notification is already read",
                notification: existingNotification
            });
        }

        const io = req.app.get("io");

        if (io) {
            io.to(
                `user:${req.user._id.toString()}`
            ).emit("notification:read", {
                notificationId: notification._id,
                readAt: notification.readAt
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notification marked as read",
            notification
        });

    } catch (error) {
        console.error(
            "Mark notification as read error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to mark notification as read"
        });
    }
};

// ---------------- MARK ALL NOTIFICATIONS AS READ ----------------

const markAllAsRead = async (req, res) => {
    try {
        const readAt = new Date();

        const result =
            await notificationModel.updateMany(
                {
                    recipient: req.user._id,
                    isRead: false,

                    createdAt: {
                        $lte: readAt
                    }
                },

                {
                    $set: {
                        isRead: true,
                        readAt
                    }
                }
            );

        const io = req.app.get("io");

        if (io && result.modifiedCount > 0) {
            io.to(
                `user:${req.user._id.toString()}`
            ).emit("notification:read-all", {
                modifiedCount: result.modifiedCount,
                readAt
            });
        }

        return res.status(200).json({
            success: true,
            message: "All notifications marked as read",
            modifiedCount: result.modifiedCount
        });

    } catch (error) {
        console.error(
            "Mark all notifications as read error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to mark all notifications as read"
        });
    }
};

// ---------------- DELETE NOTIFICATION ----------------

const deleteNotification = async (req, res) => {
    try {
        const { id } = req.params;

        const notification =
            await notificationModel.findOneAndDelete({
                _id: id,
                recipient: req.user._id
            });

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }

        const io = req.app.get("io");

        if (io) {
            io.to(
                `user:${req.user._id.toString()}`
            ).emit("notification:deleted", {
                notificationId: notification._id
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notification deleted successfully"
        });

    } catch (error) {
        console.error(
            "Delete notification error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to delete notification"
        });
    }
};

// ---------------- CLEAR READ NOTIFICATIONS ----------------

const clearReadNotifications = async (req, res) => {
    try {
        const clearedAt = new Date();

        const result =
            await notificationModel.deleteMany({
                recipient: req.user._id,
                isRead: true,

                readAt: {
                    $lte: clearedAt
                }
            });

        const io = req.app.get("io");

        if (io && result.deletedCount > 0) {
            io.to(
                `user:${req.user._id.toString()}`
            ).emit("notification:cleared", {
                deletedCount: result.deletedCount,
                clearedAt
            });
        }

        return res.status(200).json({
            success: true,
            message: "Read notifications cleared successfully",
            deletedCount: result.deletedCount
        });

    } catch (error) {
        console.error(
            "Clear notifications error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to clear notifications"
        });
    }
};

module.exports = {
    getNotifications,
    getUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearReadNotifications
};