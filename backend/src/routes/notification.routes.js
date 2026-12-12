const express = require("express");

const {
    getNotifications,
    getUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearReadNotifications
} = require("../controllers/notification.controller");

const {
    notificationIdValidator,
    notificationListValidator
} = require("../validators/notification.validator");

const {
    isLoggedIn
} = require("../middleware/auth.middleware");

const validate =
    require("../middleware/validate.middleware");

const router = express.Router();

// ---------------- GET NOTIFICATIONS ----------------

router.get(
    "/",
    isLoggedIn,
    notificationListValidator,
    validate,
    getNotifications
);

// ---------------- GET UNREAD COUNT ----------------

router.get(
    "/unread-count",
    isLoggedIn,
    getUnreadCount
);

// ---------------- MARK ALL AS READ ----------------

router.patch(
    "/read-all",
    isLoggedIn,
    markAllAsRead
);

// ---------------- CLEAR READ NOTIFICATIONS ----------------

router.delete(
    "/clear-read",
    isLoggedIn,
    clearReadNotifications
);

// ---------------- MARK SINGLE NOTIFICATION AS READ ----------------

router.patch(
    "/:id/read",
    isLoggedIn,
    notificationIdValidator,
    validate,
    markAsRead
);

// ---------------- DELETE NOTIFICATION ----------------

router.delete(
    "/:id",
    isLoggedIn,
    notificationIdValidator,
    validate,
    deleteNotification
);

module.exports = router;