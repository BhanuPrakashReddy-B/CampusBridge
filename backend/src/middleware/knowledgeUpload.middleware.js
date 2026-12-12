const multer = require("multer");

const MAX_PDF_SIZE = 20 * 1024 * 1024;

const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: MAX_PDF_SIZE,
        files: 1,
        fields: 2,
        parts: 3
    },

    fileFilter: (req, file, cb) => {
        if (
            file.mimetype !== "application/pdf" ||
            !file.originalname.toLowerCase().endsWith(".pdf")
        ) {
            return cb(new Error("Only PDF files are allowed"));
        }

        cb(null, true);
    }
});

// ---------------- UPLOAD KNOWLEDGE PDF ----------------

const uploadKnowledgePDF = (req, res, next) => {
    upload.single("file")(req, res, (error) => {
        if (error) {
            if (error.code === "LIMIT_FILE_SIZE") {
                return res.status(413).json({
                    success: false,
                    message: "PDF size cannot exceed 20 MB"
                });
            }

            return res.status(400).json({
                success: false,
                message: "Invalid PDF upload"
            });
        }

        if (!req.file || !req.file.buffer.length) {
            return res.status(400).json({
                success: false,
                message: "PDF file is required"
            });
        }

        const signature = req.file.buffer
            .subarray(0, 5)
            .toString();

        if (signature !== "%PDF-") {
            return res.status(400).json({
                success: false,
                message: "Invalid PDF file content"
            });
        }

        next();
    });
};

module.exports = uploadKnowledgePDF;