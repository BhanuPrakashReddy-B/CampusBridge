const multer = require("multer");

const path = require("path");

const {
    MAX_RESUME_SIZE,
    MAX_RESUME_SIZE_MB
} = require("../config/ai.config");


// ---------------- MULTER CONFIGURATION ----------------

const upload = multer({

    storage: multer.memoryStorage(),

    limits: {

        fileSize: MAX_RESUME_SIZE,

        files: 1,

        fields: 2,

        fieldSize: 100 * 1024,

        parts: 4
    },

    fileFilter: (req, file, callback) => {

        const extension = path.extname(
            file.originalname
        ).toLowerCase();

        if (
            extension !== ".pdf" ||
            file.mimetype !== "application/pdf"
        ) {

            return callback(
                new Error("Only PDF resumes are supported")
            );
        }

        callback(null, true);
    }
});


// ---------------- UPLOAD RESUME ----------------

const uploadResume = (req, res, next) => {

    upload.single("resume")(req, res, (error) => {

        if (error) {

            if (error.code === "LIMIT_FILE_SIZE") {

                return res.status(413).json({

                    success: false,

                    message:
                        `Resume cannot exceed ${MAX_RESUME_SIZE_MB} MB`
                });
            }

            return res.status(400).json({

                success: false,

                message: error.message
            });
        }

        if (!req.file) {

            return res.status(400).json({

                success: false,

                message: "Resume PDF is required"
            });
        }

        // Verify PDF file signature

        const signature = req.file.buffer
            .subarray(0, 5)
            .toString("ascii");

        if (signature !== "%PDF-") {

            return res.status(400).json({

                success: false,

                message: "Invalid PDF file"
            });
        }

        next();
    });
};


module.exports = uploadResume;