const axios = require("axios");
const FormData = require("form-data");

const AI_SERVICE_URL = process.env.AI_SERVICE_URL;
const AI_SERVICE_SECRET = process.env.AI_SERVICE_SECRET;

const AI_SERVICE_TIMEOUT_MS = Number(
    process.env.AI_SERVICE_TIMEOUT_MS || 180000
);

const knowledgeClient = axios.create({
    baseURL: `${AI_SERVICE_URL.replace(/\/+$/, "")}/api/knowledge`,
    timeout: AI_SERVICE_TIMEOUT_MS,
    maxRedirects: 0,
    maxBodyLength: 25 * 1024 * 1024,
    maxContentLength: 5 * 1024 * 1024,

    headers: {
        "X-Service-Secret": AI_SERVICE_SECRET
    }
});

// ---------------- VALIDATE SERVICE RESPONSE ----------------

const getResponseData = (response) => {
    if (
        response.data?.success !== true ||
        !response.data.data
    ) {
        throw new Error("Invalid knowledge service response");
    }

    return response.data.data;
};

// ---------------- INDEX PDF ----------------

const indexPDF = async (source, buffer) => {
    const form = new FormData();

    form.append("file", buffer, {
        filename: source.filename,
        contentType: "application/pdf",
        knownLength: buffer.length
    });

    form.append("source_id", source._id.toString());
    form.append("title", source.title);

    const response = await knowledgeClient.post(
        "/pdf",
        form,
        {
            headers: form.getHeaders()
        }
    );

    return getResponseData(response);
};

// ---------------- INDEX WEBSITE ----------------

const indexWebsite = async (source) => {
    const response = await knowledgeClient.post("/website", {
        source_id: source._id.toString(),
        url: source.url,
        title: source.title
    });

    return getResponseData(response);
};

// ---------------- INDEX COMMUNITY RECORDS ----------------

const indexCommunityRecords = async (records) => {
    if (!records.length) {
        return {
            success: true,
            processed: 0,
            failed: 0,
            results: [],
            failures: []
        };
    }

    const response = await knowledgeClient.post(
        "/community",
        { records }
    );

    const data = getResponseData(response);

    if (!data.result) {
        throw new Error("Missing community indexing result");
    }

    return data.result;
};

// ---------------- DELETE KNOWLEDGE SOURCE ----------------

const removeKnowledgeSource = async (sourceType, sourceId) => {
    const response = await knowledgeClient.delete(
        `/sources/${sourceType}/${sourceId}`
    );

    return getResponseData(response);
};

// ---------------- GET KNOWLEDGE STATISTICS ----------------

const getKnowledgeStatistics = async () => {
    const response = await knowledgeClient.get("/stats");

    return getResponseData(response);
};

const reconcileCommunity = async (sourceType, ids) => {
    const response = await knowledgeClient.post("/community/reconcile", {
        source_type: sourceType, active_source_ids: ids, snapshot_complete: true
    });
    return getResponseData(response);
};

module.exports = {
    reconcileCommunity,
    indexPDF,
    indexWebsite,
    indexCommunityRecords,
    removeKnowledgeSource,
    getKnowledgeStatistics
};