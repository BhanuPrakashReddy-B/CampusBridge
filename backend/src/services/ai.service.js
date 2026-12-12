const axios = require("axios");

const FormData = require("form-data");

const {
    AI_SERVICE_URL,
    AI_SERVICE_SECRET,
    AI_SERVICE_TIMEOUT_MS,
    MAX_RESUME_SIZE,
    validateAIConfig
} = require("../config/ai.config");


// ---------------- AI HTTP CLIENT ----------------

const aiClient = axios.create({

    baseURL: AI_SERVICE_URL,

    timeout: AI_SERVICE_TIMEOUT_MS,

    maxBodyLength: MAX_RESUME_SIZE + 512 * 1024,

    maxContentLength: 2 * 1024 * 1024,

    maxRedirects: 0
});


// ---------------- ANALYZE RESUME ----------------

const analyzeResume = async (
    file,
    jobDescription,
    useAI = false
) => {

    validateAIConfig();

    const formData = new FormData();

    formData.append(

        "resume",

        file.buffer,

        {
            filename: "resume.pdf",

            contentType: "application/pdf",

            knownLength: file.size
        }
    );

    formData.append(

        "job_description",

        jobDescription
    );

    formData.append(

        "use_ai",

        String(useAI)
    );

    const response = await aiClient.post(

        "/api/resume/analyze",

        formData,

        {
            headers: {

                ...formData.getHeaders(),

                "X-Service-Secret":
                    AI_SERVICE_SECRET
            }
        }
    );

    return response.data;
};


// ---------------- CHECK AI SERVICE HEALTH ----------------

const checkAIHealth = async () => {

    const response = await aiClient.get(

        "/api/health/",

        {
            timeout: 5000
        }
    );

    return response.data;
};


module.exports = {

    analyzeResume,

    checkAIHealth
};