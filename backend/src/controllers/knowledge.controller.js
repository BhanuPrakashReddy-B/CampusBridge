const fs = require("fs/promises");
const path = require("path");
const { createHash, randomUUID } = require("crypto");

const knowledgeSourceModel = require(
    "../models/knowledgeSource.model"
);

const {
    indexPDF,
    indexWebsite,
    removeKnowledgeSource,
    getKnowledgeStatistics
} = require("../services/knowledgeAI.service");

const {
    synchronizeCommunity
} = require("../services/knowledgeSync.service");

const STORAGE_DIR = process.env.KNOWLEDGE_STORAGE_DIR
    ? path.resolve(process.env.KNOWLEDGE_STORAGE_DIR)
    : path.resolve(__dirname, "../../storage/knowledge");

const MAX_PDF_SIZE = 20 * 1024 * 1024;

// ---------------- COMPUTE PDF HASH ----------------

const computeFileHash = (buffer) => {
    return createHash("sha256")
        .update(buffer)
        .digest("hex");
};

// ---------------- NORMALIZE WEBSITE URL ----------------

const normalizeWebsiteURL = (value) => {
    const url = new URL(value);

    if (
        url.protocol !== "https:" ||
        url.username ||
        url.password ||
        (url.port && url.port !== "443")
    ) {
        throw new Error("Invalid website URL");
    }

    url.hash = "";

    return url.toString();
};

// ---------------- GET PRIVATE FILE PATH ----------------

const getStoredFilePath = (filename) => {
    if (
        typeof filename !== "string" ||
        !/^[a-f0-9-]{36}\.pdf$/.test(filename)
    ) {
        throw new Error("Invalid stored filename");
    }

    return path.join(STORAGE_DIR, filename);
};

// ---------------- FORMAT SOURCE RESPONSE ----------------

const formatSource = (source) => {
    const result = source.toObject
        ? source.toObject()
        : { ...source };

    delete result.storedFilename;

    return result;
};

// ---------------- REMOVE STORED PDF ----------------

const removeStoredPDF = async (filename) => {
    if (!filename) {
        return;
    }

    try {
        await fs.unlink(getStoredFilePath(filename));
    } catch (error) {
        if (error.code !== "ENOENT") {
            throw error;
        }
    }
};

// ---------------- PROCESS KNOWLEDGE SOURCE ----------------

const processSource = async (sourceId) => {
    const source = await knowledgeSourceModel.findOneAndUpdate(
        {
            _id: sourceId,
            status: {
                $in: ["pending", "indexed", "failed"]
            }
        },
        {
            $set: {
                status: "indexing",
                errorMessage: null
            },
            $inc: {
                indexingAttempts: 1
            }
        },
        {
            returnDocument: "after"
        }
    ).select("+storedFilename");

    if (!source) {
        const error = new Error(
            "Source is unavailable or already being processed"
        );

        error.code = "SOURCE_BUSY";

        throw error;
    }

    try {
        let result;

        if (source.sourceType === "university_pdf") {
            const filePath = getStoredFilePath(
                source.storedFilename
            );

            const stats = await fs.stat(filePath);

            if (stats.size > MAX_PDF_SIZE) {
                throw new Error("Stored PDF exceeds size limit");
            }

            const buffer = await fs.readFile(filePath);

            result = await indexPDF(source, buffer);
        } else {
            result = await indexWebsite(source);
        }

        if (
            result.success === false ||
            !Number.isInteger(result.total_chunks) ||
            result.total_chunks < 1
        ) {
            throw new Error("Invalid indexing result");
        }

        const updates = {
            status: "indexed",
            errorMessage: null,
            chunkCount: result.total_chunks,
            characterCount: result.character_count || 0,
            pageCount: result.page_count || 0,
            lastIndexedAt: new Date()
        };

        if (result.content_hash) {
            updates.contentHash = result.content_hash;
        }

        return await knowledgeSourceModel.findByIdAndUpdate(
            sourceId,
            { $set: updates },
            {
                returnDocument: "after",
                runValidators: true
            }
        );
    } catch (error) {
        console.error(
            "Knowledge indexing failed:",
            sourceId.toString(),
            error.name
        );

        return await knowledgeSourceModel.findByIdAndUpdate(
            sourceId,
            {
                $set: {
                    status: "failed",
                    errorMessage:
                        "Indexing failed. Check the AI service and retry."
                }
            },
            { returnDocument: "after" }
        );
    }
};

// ---------------- UPLOAD UNIVERSITY PDF ----------------

const uploadPDF = async (req, res) => {
    let storedFilename;
    let source;

    try {
        const buffer = req.file.buffer;

        const contentHash = computeFileHash(buffer);

        const existingSource = await knowledgeSourceModel.findOne({
            sourceType: "university_pdf",
            contentHash
        });

        if (existingSource) {
            return res.status(409).json({
                success: false,
                message: "This PDF already exists",
                source: formatSource(existingSource)
            });
        }

        const filename = path.basename(
            req.file.originalname.replace(/\\/g, "/")
        ).slice(0, 255);

        const title = req.body.title ||
            filename.replace(/\.pdf$/i, "").slice(0, 300);

        storedFilename = `${randomUUID()}.pdf`;

        await fs.mkdir(STORAGE_DIR, {
            recursive: true
        });

        await fs.writeFile(
            getStoredFilePath(storedFilename),
            buffer,
            {
                flag: "wx",
                mode: 0o600
            }
        );

        source = await knowledgeSourceModel.create({
            title,
            sourceType: "university_pdf",
            filename,
            storedFilename,
            contentHash,
            fileSize: buffer.length,
            uploadedBy: req.user._id
        });

        const indexedSource = await processSource(source._id);

        return res.status(201).json({
            success: indexedSource.status === "indexed",
            message: indexedSource.status === "indexed"
                ? "PDF uploaded and indexed successfully"
                : "PDF saved, but indexing failed. Retry indexing.",
            source: formatSource(indexedSource)
        });
    } catch (error) {
        if (!source && storedFilename) {
            await removeStoredPDF(storedFilename)
                .catch(() => {});
        }

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "PDF already exists"
            });
        }

        console.error("Upload knowledge PDF:", error.name);

        return res.status(500).json({
            success: false,
            message: "Unable to upload university PDF"
        });
    }
};

// ---------------- ADD UNIVERSITY WEBSITE ----------------

const addWebsite = async (req, res) => {
    let url;

    try {
        url = normalizeWebsiteURL(req.body.url);
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: "Invalid website URL"
        });
    }

    try {
        const existingSource = await knowledgeSourceModel.findOne({
            sourceType: "university_website",
            url
        });

        if (existingSource) {
            return res.status(409).json({
                success: false,
                message: "Website already exists",
                source: formatSource(existingSource)
            });
        }

        const source = await knowledgeSourceModel.create({
            title: req.body.title || new URL(url).hostname,
            sourceType: "university_website",
            url,
            uploadedBy: req.user._id
        });

        const indexedSource = await processSource(source._id);

        return res.status(201).json({
            success: indexedSource.status === "indexed",
            message: indexedSource.status === "indexed"
                ? "Website indexed successfully"
                : "Website registered, but indexing failed",
            source: formatSource(indexedSource)
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Website already exists"
            });
        }

        console.error("Add knowledge website:", error.name);

        return res.status(500).json({
            success: false,
            message: "Unable to add university website"
        });
    }
};

// ---------------- GET KNOWLEDGE SOURCES ----------------

const getSources = async (req, res) => {
    try {
        const page = Number(req.query.page || 1);
        const limit = Number(req.query.limit || 20);

        const filter = {};

        if (req.query.sourceType) {
            filter.sourceType = req.query.sourceType;
        }

        if (req.query.status) {
            filter.status = req.query.status;
        }

        const [sources, total] = await Promise.all([
            knowledgeSourceModel.find(filter)
                .populate("uploadedBy", "name username")
                .sort({ createdAt: -1, _id: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),

            knowledgeSourceModel.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            sources,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
                hasMore: page * limit < total
            }
        });
    } catch (error) {
        console.error("Get knowledge sources:", error.name);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve knowledge sources"
        });
    }
};

// ---------------- GET SINGLE SOURCE ----------------

const getSource = async (req, res) => {
    try {
        const source = await knowledgeSourceModel.findById(
            req.params.id
        ).populate("uploadedBy", "name username");

        if (!source) {
            return res.status(404).json({
                success: false,
                message: "Knowledge source not found"
            });
        }

        return res.status(200).json({
            success: true,
            source: formatSource(source)
        });
    } catch (error) {
        console.error("Get knowledge source:", error.name);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve knowledge source"
        });
    }
};

// ---------------- REINDEX KNOWLEDGE SOURCE ----------------

const reindexSource = async (req, res) => {
    try {
        const exists = await knowledgeSourceModel.exists({
            _id: req.params.id
        });

        if (!exists) {
            return res.status(404).json({
                success: false,
                message: "Knowledge source not found"
            });
        }

        const source = await processSource(req.params.id);

        const indexed = source.status === "indexed";

        return res.status(indexed ? 200 : 503).json({
            success: indexed,
            message: indexed
                ? "Knowledge source reindexed successfully"
                : "Knowledge source indexing failed",
            source: formatSource(source)
        });
    } catch (error) {
        if (error.code === "SOURCE_BUSY") {
            return res.status(409).json({
                success: false,
                message: error.message
            });
        }

        console.error("Reindex knowledge source:", error.name);

        return res.status(500).json({
            success: false,
            message: "Unable to reindex knowledge source"
        });
    }
};

// ---------------- DELETE KNOWLEDGE SOURCE ----------------

const deleteSource = async (req, res) => {
    let source;

    try {
        source = await knowledgeSourceModel.findOneAndUpdate(
            {
                _id: req.params.id,
                status: {
                    $in: [
                        "pending",
                        "indexed",
                        "failed",
                        "deletion_failed"
                    ]
                }
            },
            {
                $set: {
                    status: "deleting",
                    errorMessage: null
                }
            },
            { returnDocument: "after" }
        ).select("+storedFilename");

        if (!source) {
            const exists = await knowledgeSourceModel.exists({
                _id: req.params.id
            });

            return res.status(exists ? 409 : 404).json({
                success: false,
                message: exists
                    ? "Knowledge source is being processed"
                    : "Knowledge source not found"
            });
        }

        // Delete vector chunks first.
        await removeKnowledgeSource(
            source.sourceType,
            source._id.toString()
        );

        // Delete original PDF.
        if (source.sourceType === "university_pdf") {
            await removeStoredPDF(source.storedFilename);
        }

        // Delete MongoDB source registry.
        await knowledgeSourceModel.deleteOne({
            _id: source._id,
            status: "deleting"
        });

        return res.status(200).json({
            success: true,
            message: "Knowledge source deleted successfully"
        });
    } catch (error) {
        if (source) {
            await knowledgeSourceModel.updateOne(
                { _id: source._id, status: "deleting" },
                {
                    $set: {
                        status: "deletion_failed",
                        errorMessage: "Deletion failed. Please retry."
                    }
                }
            ).catch(() => {});
        }

        console.error("Delete knowledge source:", error.name);

        return res.status(503).json({
            success: false,
            message: "Unable to completely delete knowledge source"
        });
    }
};

// ---------------- GET KNOWLEDGE DASHBOARD ----------------

const getKnowledgeStats = async (req, res) => {
    try {
        const [sourceStats, vectorStats] = await Promise.all([
            knowledgeSourceModel.aggregate([
                {
                    $group: {
                        _id: {
                            sourceType: "$sourceType",
                            status: "$status"
                        },
                        count: { $sum: 1 },
                        chunks: { $sum: "$chunkCount" }
                    }
                }
            ]),

            getKnowledgeStatistics()
        ]);

        const summary = {
            totalSources: 0,
            indexedSources: 0,
            failedSources: 0,
            processingSources: 0,
            pdfSources: 0,
            websiteSources: 0
        };

        for (const item of sourceStats) {
            summary.totalSources += item.count;

            if (item._id.status === "indexed") {
                summary.indexedSources += item.count;
            }

            if (
                ["failed", "deletion_failed"].includes(
                    item._id.status
                )
            ) {
                summary.failedSources += item.count;
            }

            if (
                ["pending", "indexing", "deleting"].includes(
                    item._id.status
                )
            ) {
                summary.processingSources += item.count;
            }

            if (item._id.sourceType === "university_pdf") {
                summary.pdfSources += item.count;
            } else {
                summary.websiteSources += item.count;
            }
        }

        return res.status(200).json({
            success: true,
            data: {
                summary,
                sourceStats,
                vectorStats
            }
        });
    } catch (error) {
        console.error("Knowledge statistics:", error.name);

        return res.status(503).json({
            success: false,
            message: "Knowledge statistics are temporarily unavailable"
        });
    }
};

// ---------------- SYNCHRONIZE COMMUNITY ----------------

const syncCommunityKnowledge = async (req, res) => {
    try {
        const {
            sourceType = "all",
            cursor = null,
            limit = 20
        } = req.body || {};

        if (sourceType === "all" && cursor) {
            return res.status(400).json({
                success: false,
                message: "Cursor requires a specific source type"
            });
        }

        const result = await synchronizeCommunity(
            sourceType,
            cursor,
            limit
        );

        return res.status(200).json({
            success: result.success,
            message: result.success
                ? "Community synchronization completed"
                : "Community synchronization completed with failures",
            data: result
        });
    } catch (error) {
        console.error("Community synchronization:", error.name);

        return res.status(503).json({
            success: false,
            message: "Unable to synchronize community knowledge"
        });
    }
};

module.exports = {
    uploadPDF,
    addWebsite,
    getSources,
    getSource,
    reindexSource,
    deleteSource,
    getKnowledgeStats,
    syncCommunityKnowledge
};