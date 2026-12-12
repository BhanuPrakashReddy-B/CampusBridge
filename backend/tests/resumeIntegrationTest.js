const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");
const path = require("path");
const assert = require("node:assert/strict");


const BASE_URL = "http://localhost:5000/api";

const ACCESS_TOKEN = process.env.TEST_ACCESS_TOKEN;

const RESUME_PATH = process.env.TEST_RESUME_PATH;

const USE_AI = process.env.TEST_USE_AI === "true";


const JOB_DESCRIPTION = `
Machine Learning Engineer Intern

Required Skills:
Python, Machine Learning, Deep Learning,
NLP, Scikit-learn, Pandas, NumPy,
SQL, FastAPI, LangChain, RAG, Docker and AWS.

Responsibilities:
Develop machine learning models.
Build NLP and Generative AI applications.
Evaluate model performance and deploy ML systems.
`;


const api = axios.create({

    baseURL: BASE_URL,

    timeout: 200000,

    validateStatus: () => true
});


let passed = 0;
let failed = 0;


// ---------------- VALIDATE TEST CONFIG ----------------

const validateTestConfig = () => {

    if (!ACCESS_TOKEN) {

        throw new Error(
            "TEST_ACCESS_TOKEN is required"
        );
    }

    if (!RESUME_PATH) {

        throw new Error(
            "TEST_RESUME_PATH is required"
        );
    }

    if (!fs.existsSync(RESUME_PATH)) {

        throw new Error(
            "Resume file does not exist"
        );
    }

    if (
        path.extname(RESUME_PATH).toLowerCase() !== ".pdf"
    ) {

        throw new Error(
            "Test resume must be a PDF"
        );
    }
};


// ---------------- CREATE REQUEST ----------------

const sendResumeRequest = async (options = {}) => {

    const {
        authenticated = true,
        includeResume = true,
        jobDescription = JOB_DESCRIPTION,
        useAI = false,
        invalidPDF = false
    } = options;

    const formData = new FormData();

    if (includeResume) {

        if (invalidPDF) {

            formData.append(

                "resume",

                Buffer.from("Invalid PDF content"),

                {
                    filename: "invalid.pdf",
                    contentType: "application/pdf"
                }
            );

        } else {

            formData.append(

                "resume",

                fs.createReadStream(RESUME_PATH),

                {
                    filename: "test-resume.pdf",
                    contentType: "application/pdf"
                }
            );
        }
    }

    formData.append(
        "job_description",
        jobDescription
    );

    formData.append(
        "use_ai",
        String(useAI)
    );

    const headers = {
        ...formData.getHeaders()
    };

    if (authenticated) {

        headers.Authorization =
            `Bearer ${ACCESS_TOKEN}`;
    }

    return await api.post(

        "/resume/analyze",

        formData,

        { headers }
    );
};


// ---------------- RUN INDIVIDUAL TEST ----------------

const runTest = async (name, testFunction) => {

    const startTime = Date.now();

    try {

        await testFunction();

        passed++;

        console.log(
            `[PASS] ${name} (${Date.now() - startTime}ms)`
        );

    } catch (error) {

        failed++;

        console.error(`[FAIL] ${name}`);

        console.error(error.message);
    }
};


// ---------------- CHECK SERVICE STATUS ----------------

const testServiceStatus = async () => {

    const response = await api.get(

        "/resume/status",

        {
            headers: {
                Authorization: `Bearer ${ACCESS_TOKEN}`
            }
        }
    );

    assert.equal(response.status, 200);

    assert.equal(response.data.success, true);

    assert.equal(response.data.status, "healthy");
};


// ---------------- VALIDATE ANALYSIS RESPONSE ----------------

const validateAnalysisResponse = (data) => {

    assert.equal(data.success, true);

    assert.ok(data.analysis);

    const {
        scoring,
        skills,
        semantic_similarity,
        completeness,
        feedback
    } = data.analysis;

    assert.ok(scoring);
    assert.ok(skills);
    assert.ok(semantic_similarity);
    assert.ok(completeness);
    assert.ok(feedback);

    assert.ok(
        Number.isFinite(scoring.overall_score)
    );

    assert.ok(
        scoring.overall_score >= 0 &&
        scoring.overall_score <= 100
    );

    assert.ok(
        Array.isArray(skills.matched_skills)
    );

    assert.ok(
        Array.isArray(skills.missing_skills)
    );

    assert.ok(
        Array.isArray(feedback.recommendations)
    );

    assert.ok(data.resume);

    assert.ok(data.resume.page_count > 0);
};


// ---------------- VALID RESUME ANALYSIS ----------------

const testValidResume = async () => {

    const response = await sendResumeRequest();

    assert.equal(response.status, 200);

    validateAnalysisResponse(response.data);

    const analysis = response.data.analysis;

    assert.equal(
        analysis.feedback.ai_generated,
        false
    );

    assert.equal(
        analysis.feedback.ai_status,
        "disabled"
    );

    console.log("\nResume Analysis Results:");

    console.log(
        "Overall Score:",
        analysis.scoring.overall_score
    );

    console.log(
        "Skill Match:",
        analysis.skills.skill_match_score
    );

    console.log(
        "Semantic Similarity:",
        analysis.semantic_similarity.semantic_similarity_score
    );

    console.log(
        "Completeness:",
        analysis.completeness.completeness_score
    );

    console.log(
        "Matched Skills:",
        analysis.skills.matched_skills
    );

    console.log(
        "Missing Skills:",
        analysis.skills.missing_skills
    );

    console.log();
};


// ---------------- MISSING AUTHENTICATION ----------------

const testMissingAuthentication = async () => {

    const response = await sendResumeRequest({

        authenticated: false
    });

    assert.equal(response.status, 401);
};


// ---------------- MISSING RESUME ----------------

const testMissingResume = async () => {

    const response = await sendResumeRequest({

        includeResume: false
    });

    assert.equal(response.status, 400);
};


// ---------------- INVALID PDF ----------------

const testInvalidPDF = async () => {

    const response = await sendResumeRequest({

        invalidPDF: true
    });

    assert.equal(response.status, 400);
};


// ---------------- EMPTY JOB DESCRIPTION ----------------

const testEmptyJobDescription = async () => {

    const response = await sendResumeRequest({

        jobDescription: "   "
    });

    assert.equal(response.status, 400);
};


// ---------------- LONG JOB DESCRIPTION ----------------

const testLongJobDescription = async () => {

    const response = await sendResumeRequest({

        jobDescription: "Python ".repeat(3000)
    });

    assert.equal(response.status, 400);
};


// ---------------- INVALID AI OPTION ----------------

const testInvalidAIOption = async () => {

    const response = await sendResumeRequest({

        useAI: "invalid"
    });

    assert.equal(response.status, 400);
};


// ---------------- AI RECOMMENDATIONS ----------------

const testAIRecommendations = async () => {

    const response = await sendResumeRequest({

        useAI: true
    });

    assert.equal(response.status, 200);

    validateAnalysisResponse(response.data);

    const feedback = response.data.analysis.feedback;

    assert.ok(

        ["success", "unavailable"].includes(
            feedback.ai_status
        )
    );

    if (feedback.ai_status === "success") {

        assert.equal(
            feedback.ai_generated,
            true
        );

        assert.ok(feedback.ai_feedback.summary);

        console.log(
            "Gemini Model:",
            feedback.ai_feedback.model
        );

    } else {

        assert.equal(
            feedback.ai_generated,
            false
        );

        assert.ok(
            feedback.recommendations.length > 0
        );

        console.log(
            "Gemini unavailable. Local fallback verified."
        );
    }
};


// ---------------- RUN ALL TESTS ----------------

const runIntegrationTests = async () => {

    validateTestConfig();

    console.log("\nCampusBridge Resume Integration Tests\n");

    await runTest(
        "AI service health",
        testServiceStatus
    );

    await runTest(
        "Valid resume analysis",
        testValidResume
    );

    await runTest(
        "Missing authentication",
        testMissingAuthentication
    );

    await runTest(
        "Missing resume",
        testMissingResume
    );

    await runTest(
        "Invalid PDF",
        testInvalidPDF
    );

    await runTest(
        "Empty job description",
        testEmptyJobDescription
    );

    await runTest(
        "Long job description",
        testLongJobDescription
    );

    await runTest(
        "Invalid AI option",
        testInvalidAIOption
    );

    if (USE_AI) {

        await runTest(
            "AI recommendations",
            testAIRecommendations
        );

    } else {

        console.log(
            "[SKIP] AI recommendations test disabled"
        );
    }

    console.log("\n---------------- TEST SUMMARY ----------------");

    console.log("Passed:", passed);
    console.log("Failed:", failed);
    console.log("Total:", passed + failed);

    console.log("----------------------------------------------\n");

    process.exitCode = failed > 0 ? 1 : 0;
};


runIntegrationTests().catch((error) => {

    console.error(
        "Integration test error:",
        error.message
    );

    process.exitCode = 1;
});