require("dotenv").config();

const mongoose = require("mongoose");
const fs = require("fs/promises");
const path = require("path");

const {
    getCommunityKnowledge
} = require("../src/services/knowledge.service");

const SOURCE_TYPES = [
    "interview_experience",
    "community_question",
    "community_answer"
];

const OUTPUT_PATH = path.resolve(
    __dirname,
    "../../ai-service/data/processed/community_snapshot.json"
);

// ---------------- COLLECT ACTIVE SOURCE IDS ----------------

const collectSourceIds = async (sourceType) => {
    const sourceIds = new Set();
    let cursor = null;

    while (true) {
        const batch = await getCommunityKnowledge(
            sourceType,
            cursor,
            50
        );

        for (const record of batch.items) {
            sourceIds.add(record.source_id);
        }

        if (!batch.has_more) {
            break;
        }

        if (
            !batch.next_cursor ||
            batch.next_cursor === cursor
        ) {
            throw new Error("Invalid pagination cursor");
        }

        cursor = batch.next_cursor;
    }

    return [...sourceIds];
};

// ---------------- EXPORT SNAPSHOT ----------------

const exportSnapshot = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        const snapshot = {
            created_at: new Date().toISOString(),
            snapshot_complete: false,
            sources: {}
        };

        for (const sourceType of SOURCE_TYPES) {
            snapshot.sources[sourceType] =
                await collectSourceIds(sourceType);

            console.log(
                `${sourceType}:`,
                snapshot.sources[sourceType].length
            );
        }

        snapshot.snapshot_complete = true;

        await fs.mkdir(path.dirname(OUTPUT_PATH), {
            recursive: true
        });

        const temporaryPath = `${OUTPUT_PATH}.tmp`;

        await fs.writeFile(
            temporaryPath,
            JSON.stringify(snapshot, null, 4),
            "utf8"
        );

        await fs.rename(temporaryPath, OUTPUT_PATH);

        console.log("Snapshot exported successfully");
        console.log(OUTPUT_PATH);
    } catch (error) {
        console.error("Snapshot export failed:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

exportSnapshot();