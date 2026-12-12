const {
    getCommunityKnowledge
} = require("./knowledge.service");

const {
    indexCommunityRecords,
    removeKnowledgeSource
} = require("./knowledgeAI.service");

const SOURCE_TYPES = [
    "interview_experience",
    "community_question",
    "community_answer"
];

// ---------------- SYNCHRONIZE COMMUNITY BATCH ----------------

const synchronizeCommunityBatch = async (
    sourceType,
    cursor = null,
    limit = 20
) => {
    if (!SOURCE_TYPES.includes(sourceType)) {
        throw new Error("Invalid community source type");
    }

    const batch = await getCommunityKnowledge(
        sourceType,
        cursor,
        limit
    );

    const result = await indexCommunityRecords(batch.items);

    return {
        sourceType,
        received: batch.items.length,
        processed: result.processed || 0,
        failed: result.failed || 0,
        added: result.total_added || 0,
        retained: result.total_retained || 0,
        updated: result.total_updated || 0,
        deleted: result.total_deleted || 0,
        failures: result.failures || [],
        hasMore: batch.has_more,
        nextCursor: batch.next_cursor
    };
};

// ---------------- SYNCHRONIZE ALL SOURCE TYPES ----------------

const synchronizeCommunity = async (
    sourceType = "all",
    cursor = null,
    limit = 20
) => {
    if (sourceType === "all" && cursor) {
        throw new Error(
            "A cursor requires a specific source type"
        );
    }

    const types = sourceType === "all"
        ? SOURCE_TYPES
        : [sourceType];

    const results = [];

    for (const type of types) {
        const result = await synchronizeCommunityBatch(
            type,
            cursor,
            limit
        );

        results.push(result);
    }

    return {
        success: results.every((item) => item.failed === 0),

        totalProcessed: results.reduce(
            (total, item) => total + item.processed,
            0
        ),

        totalFailed: results.reduce(
            (total, item) => total + item.failed,
            0
        ),

        results
    };
};

// ---------------- SYNCHRONIZE SINGLE RECORD ----------------

const synchronizeCommunityRecord = async (record) => {
    if (!SOURCE_TYPES.includes(record.source_type)) {
        throw new Error("Unsupported community record");
    }

    const result = await indexCommunityRecords([record]);

    if (result.failed > 0 || result.processed !== 1) {
        throw new Error("Community record synchronization failed");
    }

    return result;
};

// ---------------- DELETE COMMUNITY KNOWLEDGE ----------------

const deleteCommunityKnowledge = async (sourceType, sourceId) => {
    if (!SOURCE_TYPES.includes(sourceType)) {
        throw new Error("Unsupported community source type");
    }

    return removeKnowledgeSource(
        sourceType,
        sourceId.toString()
    );
};

module.exports = {
    synchronizeCommunityBatch,
    synchronizeCommunity,
    synchronizeCommunityRecord,
    deleteCommunityKnowledge
};