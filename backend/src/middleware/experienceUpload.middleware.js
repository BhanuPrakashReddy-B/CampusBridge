const multer = require("multer");

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_MIME_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp"
];

// ---------------- STORAGE CONFIGURATION ----------------

const storage = multer.memoryStorage();

// ---------------- FILE FILTER ----------------

const fileFilter = (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
        return cb(
            new Error(
                "Only JPEG, PNG and WebP images are allowed"
            )
        );
    }

    return cb(null, true);
};

// ---------------- MULTER CONFIGURATION ----------------

const upload = multer({
    storage,

    fileFilter,

    limits: {
        fileSize: MAX_FILE_SIZE,
        files: 5,
        fields: 0,
        parts: 5
    }
}).array("images", 5);

// ---------------- VERIFY IMAGE SIGNATURE ----------------

const isValidImage = (file) => {
    const buffer = file.buffer;

    if (!buffer || buffer.length < 12) {
        return false;
    }

    // JPEG signature

    if (file.mimetype === "image/jpeg") {
        return (
            buffer[0] === 0xff &&
            buffer[1] === 0xd8 &&
            buffer[2] === 0xff
        );
    }

    // PNG signature

    if (file.mimetype === "image/png") {
        const pngSignature = Buffer.from([
            0x89, 0x50, 0x4e, 0x47,
            0x0d, 0x0a, 0x1a, 0x0a
        ]);

        return buffer
            .subarray(0, 8)
            .equals(pngSignature);
    }

    // WebP signature

    if (file.mimetype === "image/webp") {
        return (
            buffer.toString("ascii", 0, 4) === "RIFF" &&
            buffer.toString("ascii", 8, 12) === "WEBP"
        );
    }

    return false;
};

// ---------------- UPLOAD MIDDLEWARE ----------------

const uploadExperienceImages = (req, res, next) => {
    upload(req, res, (error) => {
        if (error) {
            if (error instanceof multer.MulterError) {
                if (error.code === "LIMIT_FILE_SIZE") {
                    return res.status(413).json({
                        success: false,
                        message: "Each image must be smaller than 5 MB"
                    });
                }

                if (
                    error.code === "LIMIT_FILE_COUNT" ||
                    error.code === "LIMIT_UNEXPECTED_FILE" ||
                    error.code === "LIMIT_PART_COUNT"
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Upload a maximum of 5 images using the images field"
                    });
                }
            }

            return res.status(400).json({
                success: false,
                message: error.message || "Invalid file upload"
            });
        }

        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please select at least one image"
            });
        }

        for (const file of req.files) {
            if (!isValidImage(file)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid image file detected"
                });
            }
        }

        next();
    });
};

module.exports = uploadExperienceImages;