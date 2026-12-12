require("dotenv").config();

const mongoose = require("mongoose");
const assert = require("node:assert/strict");

const connectDB = require("../src/config/db");

const {
    SOURCE_TYPES,
    getCommunityKnowledge
} = require("../src/services/knowledge.service");

const FORBIDDEN_FIELDS = [
    "password",
    "refreshToken",
    "email",
    "avatarPublicId",
    "author",
    "attachments",
    "participants"
];


// ---------------- VALIDATE EXPORTED RECORD ----------------

const validateRecord = (record, sourceType) => {

    assert.equal(record.source_type, sourceType);

    assert.ok(
        mongoose.isObjectIdOrHexString(record.source_id)
    );

    for (const field of FORBIDDEN_FIELDS) {

        assert.equal(
            Object.hasOwn(record, field),
            false,
            `Forbidden field found: ${field}`
        );
    }

    if (sourceType === "interview_experience") {

        assert.ok(record.title);
        assert.ok(record.company);
        assert.ok(record.description);
        assert.ok(Array.isArray(record.rounds));
    }

    if (sourceType === "community_question") {

        assert.ok(record.title);
        assert.ok(record.description);
    }

    if (sourceType === "community_answer") {

        assert.ok(record.question_id);
        assert.ok(record.question_title);
        assert.ok(record.content);

        assert.equal(
            typeof record.is_accepted,
            "boolean"
        );
    }
};


// ---------------- TEST SOURCE EXPORT ----------------

const testSource = async (sourceType) => {

    console.log(`\nTesting: ${sourceType}`);

    let cursor = null;
    let total = 0;
    let batches = 0;

    const sourceIds = new Set();

    do {

        const result = await getCommunityKnowledge(
            sourceType,
            cursor,
            10
        );

        assert.ok(Array.isArray(result.items));

        assert.equal(
            result.count,
            result.items.length
        );

        for (const record of result.items) {

            validateRecord(record, sourceType);

            assert.equal(
                sourceIds.has(record.source_id),
                false,
                "Duplicate source detected"
            );

            sourceIds.add(record.source_id);
        }

        total += result.count;
        batches++;

        if (result.has_more) {

            assert.ok(result.next_cursor);

            assert.notEqual(
                result.next_cursor,
                cursor
            );
        }

        cursor = result.next_cursor;

    } while (cursor);

    console.log("Records exported:", total);
    console.log("Batches processed:", batches);

    if (total === 0) {
        console.log(
            "[WARNING] No eligible records available"
        );
    }

    console.log("[PASS]", sourceType);
};


// ---------------- TEST INVALID OPTIONS ----------------

const testInvalidOptions = async () => {

    await assert.rejects(
        () => getCommunityKnowledge("invalid_type")
    );

    await assert.rejects(
        () => getCommunityKnowledge(
            "interview_experience",
            null,
            101
        )
    );

    await assert.rejects(
        () => getCommunityKnowledge(
            "community_question",
            "invalid_cursor"
        )
    );

    console.log("[PASS] Invalid options rejected");
};


// ---------------- RUN TESTS ----------------

const runTests = async () => {

    try {

        await connectDB();

        for (const sourceType of SOURCE_TYPES) {
            await testSource(sourceType);
        }

        await testInvalidOptions();

        console.log(
            "\nAll knowledge service checks passed"
        );

    } catch (error) {

        console.error("Test failed:", error.message);

        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();
    }
};


runTests();