const multer = require("multer");

// ---------------- STORAGE ----------------

const storage = multer.memoryStorage();

// ---------------- FILE FILTER ----------------

const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(file.mimetype)) {
        return cb(
            new Error("Only JPG, PNG and WEBP images are allowed")
        );
    }

    cb(null, true);
};

// ---------------- MULTER CONFIGURATION ----------------

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1
    }
});

// ---------------- AVATAR UPLOAD ----------------

const uploadAvatar = (req, res, next) => {
    upload.single("avatar")(req, res, (error) => {
        if (error) {
            if (error.code === "LIMIT_FILE_SIZE") {
                return res.status(413).json({
                    success: false,
                    message: "Image size cannot exceed 5 MB"
                });
            }

            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        next();
    });
};

module.exports = {
    uploadAvatar
};