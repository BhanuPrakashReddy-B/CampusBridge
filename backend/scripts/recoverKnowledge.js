require("dotenv").config();
const mongoose = require("mongoose");
const KnowledgeSource = require("../src/models/knowledgeSource.model");

// Run only with both servers stopped, after confirming no indexing jobs remain.
const recover = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const indexing = await KnowledgeSource.updateMany({ status: "indexing" }, {
            $set: { status: "failed", errorMessage: "Interrupted indexing. Reindex this source." }
        });
        const deleting = await KnowledgeSource.updateMany({ status: "deleting" }, {
            $set: { status: "deletion_failed", errorMessage: "Interrupted deletion. Retry deletion." }
        });
        console.log({ indexing: indexing.modifiedCount, deleting: deleting.modifiedCount });
    } finally {
        await mongoose.disconnect();
    }
};
recover().catch(error => { console.error(error.name); process.exitCode = 1; });
