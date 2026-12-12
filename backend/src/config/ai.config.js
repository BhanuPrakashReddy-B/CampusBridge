const AI_SERVICE_URL =
    process.env.AI_SERVICE_URL || "http://127.0.0.1:8000";

const AI_SERVICE_SECRET =
    process.env.AI_SERVICE_SECRET || "";

const AI_SERVICE_TIMEOUT_MS = Number(
    process.env.AI_SERVICE_TIMEOUT_MS || 180000
);

const MAX_RESUME_SIZE_MB = Number(
    process.env.MAX_RESUME_SIZE_MB || 5
);

const MAX_RESUME_SIZE =
    MAX_RESUME_SIZE_MB * 1024 * 1024;

const MAX_JOB_DESCRIPTION_LENGTH = Number(
    process.env.MAX_JOB_DESCRIPTION_LENGTH || 15000
);


// ---------------- VALIDATE AI CONFIG ----------------

const validateAIConfig = () => {

    if (AI_SERVICE_SECRET.length < 32) {

        throw new Error(
            "AI service secret is not configured correctly"
        );
    }

    const url = new URL(AI_SERVICE_URL);

    if (!["http:", "https:"].includes(url.protocol)) {

        throw new Error("Invalid AI service URL");
    }

    if (
        !Number.isInteger(AI_SERVICE_TIMEOUT_MS) ||
        AI_SERVICE_TIMEOUT_MS <= 0
    ) {

        throw new Error("Invalid AI service timeout");
    }

    if (
        !Number.isInteger(MAX_RESUME_SIZE_MB) ||
        MAX_RESUME_SIZE_MB <= 0
    ) {

        throw new Error("Invalid resume size limit");
    }

    if (
        !Number.isInteger(MAX_JOB_DESCRIPTION_LENGTH) ||
        MAX_JOB_DESCRIPTION_LENGTH <= 0
    ) {

        throw new Error("Invalid job description limit");
    }
};


module.exports = {

    AI_SERVICE_URL,

    AI_SERVICE_SECRET,

    AI_SERVICE_TIMEOUT_MS,

    MAX_RESUME_SIZE_MB,

    MAX_RESUME_SIZE,

    MAX_JOB_DESCRIPTION_LENGTH,

    validateAIConfig
};