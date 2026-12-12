require("dotenv").config();

const axios = require("axios");
const assert = require("node:assert/strict");

const BASE_URL = process.env.TEST_BASE_URL ||
    "http://localhost:5000/api";

const ACCESS_TOKEN = process.env.TEST_ACCESS_TOKEN;
const SECOND_ACCESS_TOKEN = process.env.TEST_SECOND_ACCESS_TOKEN;

if (!ACCESS_TOKEN) {
    throw new Error("TEST_ACCESS_TOKEN is required");
}

const client = axios.create({
    baseURL: `${BASE_URL}/chatbot`,
    timeout: 210000,

    headers: {
        Authorization: `Bearer ${ACCESS_TOKEN}`
    },

    validateStatus: () => true
});

let conversationId = null;
let passed = 0;

const test = async (name, callback) => {
    await callback();

    passed++;

    console.log(`PASS: ${name}`);
};

const runTests = async () => {
    try {
        // ---------------- AUTHENTICATION ----------------

        await test("Reject unauthenticated requests", async () => {
            const response = await axios.get(
                `${BASE_URL}/chatbot/conversations`,
                {
                    validateStatus: () => true
                }
            );

            assert.ok([401, 403].includes(response.status));
        });

        // ---------------- SERVICE STATUS ----------------

        await test("Check chatbot status", async () => {
            const response = await client.get("/status");

            assert.equal(response.status, 200);
            assert.equal(response.data.success, true);
        });

        // ---------------- CREATE CONVERSATION ----------------

        await test("Create conversation", async () => {
            const response = await client.post("/conversations", {});

            assert.equal(response.status, 201);
            assert.equal(response.data.success, true);

            conversationId = response.data.conversation._id;

            assert.ok(conversationId);
            assert.equal(
                response.data.conversation.messageCount,
                0
            );
        });

        // ---------------- SEND GREETING ----------------

        await test("Send greeting", async () => {
            const response = await client.post(
                `/conversations/${conversationId}/messages`,
                {
                    question: "Hello"
                }
            );

            assert.equal(response.status, 201);
            assert.equal(response.data.success, true);

            assert.equal(
                response.data.userMessage.role,
                "user"
            );

            assert.equal(
                response.data.assistantMessage.role,
                "assistant"
            );

            assert.equal(
                response.data.assistantMessage.intent,
                "greeting"
            );

            assert.equal(
                response.data.conversation.messageCount,
                2
            );

            assert.equal(
                response.data.conversation.title,
                "Hello"
            );
        });

        // ---------------- MESSAGE VALIDATION ----------------

        await test("Reject empty question", async () => {
            const response = await client.post(
                `/conversations/${conversationId}/messages`,
                {
                    question: " "
                }
            );

            assert.ok([400, 422].includes(response.status));
        });

        await test("Reject oversized question", async () => {
            const response = await client.post(
                `/conversations/${conversationId}/messages`,
                {
                    question: "a".repeat(2001)
                }
            );

            assert.ok([400, 422].includes(response.status));
        });

        // ---------------- SECOND MESSAGE ----------------

        await test("Save second conversation exchange", async () => {
            const response = await client.post(
                `/conversations/${conversationId}/messages`,
                {
                    question: "Thank you"
                }
            );

            assert.equal(response.status, 201);

            assert.equal(
                response.data.conversation.messageCount,
                4
            );
        });

        // ---------------- MESSAGE HISTORY ----------------

        await test("Retrieve conversation history", async () => {
            const response = await client.get(
                `/conversations/${conversationId}/messages`
            );

            assert.equal(response.status, 200);
            assert.equal(response.data.messages.length, 4);

            assert.deepEqual(
                response.data.messages.map(
                    (message) => message.sequence
                ),
                [1, 2, 3, 4]
            );
        });

        // ---------------- PAGINATION ----------------

        await test("Paginate conversation messages", async () => {
            const firstPage = await client.get(
                `/conversations/${conversationId}/messages?limit=2`
            );

            assert.equal(firstPage.status, 200);

            assert.deepEqual(
                firstPage.data.messages.map(
                    (message) => message.sequence
                ),
                [3, 4]
            );

            assert.equal(
                firstPage.data.pagination.hasMore,
                true
            );

            const cursor = firstPage.data.pagination.nextCursor;

            const secondPage = await client.get(
                `/conversations/${conversationId}/messages?limit=2&before=${cursor}`
            );

            assert.equal(secondPage.status, 200);

            assert.deepEqual(
                secondPage.data.messages.map(
                    (message) => message.sequence
                ),
                [1, 2]
            );

            assert.equal(
                secondPage.data.pagination.hasMore,
                false
            );
        });

        // ---------------- RENAME ----------------

        await test("Rename conversation", async () => {
            const response = await client.patch(
                `/conversations/${conversationId}`,
                {
                    title: "Chatbot Integration Test"
                }
            );

            assert.equal(response.status, 200);

            assert.equal(
                response.data.conversation.title,
                "Chatbot Integration Test"
            );
        });

        // ---------------- GET CONVERSATION ----------------

        await test("Retrieve single conversation", async () => {
            const response = await client.get(
                `/conversations/${conversationId}`
            );

            assert.equal(response.status, 200);

            assert.equal(
                response.data.conversation._id,
                conversationId
            );
        });

        // ---------------- CONVERSATION LIST ----------------

        await test("Retrieve conversation list", async () => {
            const response = await client.get(
                "/conversations?page=1&limit=50"
            );

            assert.equal(response.status, 200);

            assert.ok(
                response.data.conversations.some(
                    (conversation) =>
                        conversation._id === conversationId
                )
            );
        });

        // ---------------- CROSS-USER AUTHORIZATION ----------------

        if (SECOND_ACCESS_TOKEN) {
            const secondClient = axios.create({
                baseURL: `${BASE_URL}/chatbot`,
                headers: {
                    Authorization: `Bearer ${SECOND_ACCESS_TOKEN}`
                },
                validateStatus: () => true
            });

            await test("Prevent cross-user conversation access", async () => {
                const response = await secondClient.get(
                    `/conversations/${conversationId}`
                );

                assert.equal(response.status, 404);
            });

            await test("Prevent cross-user message access", async () => {
                const response = await secondClient.get(
                    `/conversations/${conversationId}/messages`
                );

                assert.equal(response.status, 404);
            });

            await test("Prevent cross-user message creation", async () => {
                const response = await secondClient.post(
                    `/conversations/${conversationId}/messages`,
                    {
                        question: "Hello"
                    }
                );

                assert.equal(response.status, 404);
            });

            await test("Prevent cross-user rename", async () => {
                const response = await secondClient.patch(
                    `/conversations/${conversationId}`,
                    {
                        title: "Unauthorized rename"
                    }
                );

                assert.equal(response.status, 404);
            });

            await test("Prevent cross-user deletion", async () => {
                const response = await secondClient.delete(
                    `/conversations/${conversationId}`
                );

                assert.equal(response.status, 404);
            });
        } else {
            console.log(
                "SKIP: Cross-user tests require TEST_SECOND_ACCESS_TOKEN"
            );
        }

        // ---------------- OPTIONAL LIVE GENERATION ----------------

        if (process.env.TEST_LIVE_AI === "true") {
            await test("Generate live general answer", async () => {
                const response = await client.post(
                    `/conversations/${conversationId}/messages`,
                    {
                        question: "Explain binary search"
                    }
                );

                assert.equal(response.status, 201);

                assert.ok(
                    response.data.assistantMessage.content.length > 0
                );

                assert.equal(
                    response.data.assistantMessage.intent,
                    "general"
                );
            });
        }

        // ---------------- DELETE CONVERSATION ----------------

        await test("Delete conversation", async () => {
            const response = await client.delete(
                `/conversations/${conversationId}`
            );

            assert.equal(response.status, 200);
            assert.ok(response.data.deletedMessages >= 4);
        });

        await test("Deleted conversation is inaccessible", async () => {
            const response = await client.get(
                `/conversations/${conversationId}/messages`
            );

            assert.equal(response.status, 404);
        });

        conversationId = null;

        console.log(`\n${passed} tests passed`);
    } catch (error) {
        console.error("\nIntegration test failed:");
        console.error(error.message);

        process.exitCode = 1;
    } finally {
        if (conversationId) {
            try {
                const response = await client.delete(
                    `/conversations/${conversationId}`
                );

                if (![200, 404].includes(response.status)) {
                    console.error(
                        "Manual cleanup required:",
                        conversationId
                    );
                }
            } catch (error) {
                console.error(
                    "Manual cleanup required:",
                    conversationId
                );
            }
        }
    }
};

runTests();