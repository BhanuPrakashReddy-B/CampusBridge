const { SOURCE_TYPES, getCommunityKnowledge } = require("./knowledge.service");
const { indexCommunityRecords, reconcileCommunity } = require("./knowledgeAI.service");

// MongoDB remains authoritative. Refresh every eligible record after a write.
const refreshCommunityKnowledge = async () => {
    for (const sourceType of SOURCE_TYPES) {
        const ids = [];
        let cursor = null;
        do {
            const batch = await getCommunityKnowledge(sourceType, cursor, 20);
            if (batch.items.length) {
                const result = await indexCommunityRecords(batch.items);
                if (result.failed || result.processed !== batch.items.length) {
                    throw new Error("Community indexing incomplete");
                }
                ids.push(...batch.items.map(record => record.source_id));
            }
            if (!batch.has_more) break;
            if (!batch.next_cursor || batch.next_cursor === cursor) {
                throw new Error("Invalid community cursor");
            }
            cursor = batch.next_cursor;
        } while (true);
        await reconcileCommunity(sourceType, ids);
    }
};

module.exports = { refreshCommunityKnowledge };
