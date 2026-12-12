const axios = require("axios");

const aiService = require("../services/ai.service");


// ---------------- ANALYZE RESUME ----------------

const analyzeResume = async (req, res) => {

    try {

        const {
            job_description,
            use_ai = false
        } = req.body;

        const result = await aiService.analyzeResume(

            req.file,

            job_description,

            use_ai
        );

        if (
            !result ||
            result.success !== true ||
            !result.analysis
        ) {

            return res.status(502).json({

                success: false,

                message:
                    "Invalid response from AI service"
            });
        }

        return res.status(200).json({

            success: true,

            message: "Resume analyzed successfully",

            analysis: result.analysis,

            resume: {

                ...result.resume,

                filename: req.file.originalname
            }
        });

    } catch (error) {

        if (axios.isAxiosError(error)) {

            const status = error.response?.status;

            const detail = error.response?.data?.detail;

            // Request timeout

            if (
                error.code === "ECONNABORTED" ||
                error.code === "ETIMEDOUT"
            ) {

                return res.status(504).json({

                    success: false,

                    message:
                        "Resume analysis timed out. Please try again"
                });
            }

            // Invalid resume or request

            if ([400, 413, 422].includes(status)) {

                return res.status(
                    status === 413 ? 413 : 400
                ).json({

                    success: false,

                    message:
                        typeof detail === "string"
                            ? detail
                            : "Invalid resume analysis request"
                });
            }

            // Internal authentication failure

            if ([401, 403].includes(status)) {

                console.error(
                    "AI service authentication failed"
                );

                return res.status(503).json({

                    success: false,

                    message:
                        "AI service is temporarily unavailable"
                });
            }

            // AI service rate limit

            if (status === 429) {

                return res.status(429).json({

                    success: false,

                    message:
                        "AI service is busy. Please try again later"
                });
            }

            // AI service unavailable

            if (
                !error.response ||
                status === 503
            ) {

                return res.status(503).json({

                    success: false,

                    message:
                        "AI service is temporarily unavailable"
                });
            }

            return res.status(502).json({

                success: false,

                message:
                    "AI service could not complete the analysis"
            });
        }

        console.error(
            "Resume analysis error:",
            error.message
        );

        return res.status(500).json({

            success: false,

            message: "Unable to analyze resume"
        });
    }
};


// ---------------- CHECK AI SERVICE STATUS ----------------

const getAIServiceStatus = async (req, res) => {

    try {

        const result = await aiService.checkAIHealth();

        return res.status(200).json({

            success: true,

            message: "AI service is available",

            status: result.status
        });

    } catch (error) {

        return res.status(503).json({

            success: false,

            message: "AI service is unavailable",

            status: "unavailable"
        });
    }
};


module.exports = {

    analyzeResume,

    getAIServiceStatus
};