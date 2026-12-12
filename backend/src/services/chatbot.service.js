const axios = require("axios");

const AI_SERVICE_URL = process.env.AI_SERVICE_URL;
const AI_SERVICE_SECRET = process.env.AI_SERVICE_SECRET;

const AI_SERVICE_TIMEOUT_MS = Number(
    process.env.AI_SERVICE_TIMEOUT_MS || 180000
);

const MAX_HISTORY_MESSAGES = 10;
const MAX_HISTORY_CHARACTERS = 8000;
const MAX_MESSAGE_CHARACTERS = 4000;

const chatbotClient = axios.create({
    baseURL: `${AI_SERVICE_URL.replace(/\/+$/, "")}/api/chatbot`,
    timeout: AI_SERVICE_TIMEOUT_MS,
    maxRedirects: 0,
    maxBodyLength: 1024 * 1024,
    maxContentLength: 2 * 1024 * 1024,
    headers: {
        "Content-Type": "application/json",
        "X-Service-Secret": AI_SERVICE_SECRET
    }
});

// ---------------- FORMAT CONVERSATION HISTORY ----------------

const formatHistory = (messages) => {
    const history = [];

    let totalCharacters = 0;

    for (const message of messages.slice(-MAX_HISTORY_MESSAGES).reverse()) {
        if (!["user", "assistant"].includes(message.role)) {
            continue;
        }

        const content = message.content
            .trim()
            .slice(0, MAX_MESSAGE_CHARACTERS);

        if (!content) {
            continue;
        }

        if (totalCharacters + content.length > MAX_HISTORY_CHARACTERS) {
            break;
        }

        history.push({
            role: message.role,
            content
        });

        totalCharacters += content.length;
    }

    history.reverse();

    while (history.length && history[0].role === "assistant") {
        history.shift();
    }

    return history;
};

// ---------------- BUILD COMMUNITY CITATION PATH ----------------

const getCitationPath = (citation) => {
    const sourceId = citation.source_id;

    if (!/^[a-fA-F0-9]{24}$/.test(sourceId || "")) {
        return null;
    }

    if (citation.source_type === "interview_experience") {
        return `/experiences/${sourceId}`;
    }

    if (citation.source_type === "community_question") {
        return `/questions/${sourceId}`;
    }

    if (citation.source_type === "community_answer") {
        const path = citation.citation_path || citation.url;

        if (
            typeof path === "string" &&
            /^\/questions\/[a-fA-F0-9]{24}#answer-[a-fA-F0-9]{24}$/.test(path) &&
            path.endsWith(`#answer-${sourceId}`)
        ) {
            return path;
        }
    }

    return null;
};

// ---------------- FORMAT CITATIONS ----------------

const formatCitations = (citations = []) => {
    return citations.map((citation) => ({
        number: citation.number,
        sourceType: citation.source_type,
        sourceId: citation.source_id,
        sourceGroup: citation.source_group,
        title: citation.title,
        filename: citation.filename || null,
        page: citation.page ?? null,
        url: (
            citation.source_type === "university_website" &&
            typeof citation.url === "string" &&
            citation.url.startsWith("https://")
        ) ? citation.url : null,
        citationPath: getCitationPath(citation),
        similarityScore: citation.similarity_score
    }));
};

// ---------------- CHECK CHATBOT STATUS ----------------

const checkChatbotStatus = async () => {
    const response = await chatbotClient.get("/status");

    return response.data;
};

// ---------------- GENERATE CHATBOT ANSWER ----------------

const generateChatbotAnswer = async (question, messages = []) => {
    const history = formatHistory(messages);

    const response = await chatbotClient.post("/chat", {
        question,
        history
    });

    const data = response.data;

    const supportedIntents = [
        "greeting",
        "campus",
        "placement",
        "general",
        "mixed"
    ];

    const supportedStatuses = [
        "answered",
        "partial",
        "insufficient_context",
        "clarification_required",
        "disabled"
    ];

    if (
        !data ||
        data.success !== true ||
        typeof data.answer !== "string" ||
        !data.answer.trim() ||
        data.answer.length > 20000 ||
        !supportedIntents.includes(data.intent) ||
        !supportedStatuses.includes(data.status) ||
        !Array.isArray(data.citations)
    ) {
        const error = new Error("Invalid AI service response");
        error.code = "INVALID_AI_RESPONSE";

        throw error;
    }

    return {
        content: data.answer,
        intent: data.intent,
        status: data.status,
        grounded: data.grounded === true,
        model: data.model || null,
        fallbackUsed: data.fallback_used === true,
        searchQuery: data.search_query || question,
        citations: formatCitations(data.citations),
        processingTimeMs: data.processing_time_ms ?? null
    };
};

module.exports = {
    formatHistory,
    formatCitations,
    checkChatbotStatus,
    generateChatbotAnswer
};