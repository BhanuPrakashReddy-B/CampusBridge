const { refreshCommunityKnowledge } = require("../services/knowledgeRefresh.service");
const { isLoggedIn } = require("./auth.middleware");

// Single Express process only. A restart always forces a fresh synchronization.
let dirty = true;
let busy = false;

const classifyRequest = (method, path) => {
    const write = !["GET", "HEAD", "OPTIONS"].includes(method);
    if (!write) return null;
    if (method === "POST" && /^\/chatbot\/conversations\/[^/]+\/messages\/?$/i.test(path)) return "chat";
    if (/^\/(experiences|questions)(\/|$)/i.test(path) ||
        /^\/admin\/users\/[^/]+\/status\/?$/i.test(path) ||
        /^\/admin\/reports(\/|$)/i.test(path)) return "community";
    if (/^\/admin\/knowledge(\/|$)/i.test(path)) return "knowledge";
    return null;
};

const knowledgeGate = (req, res, next) => {
    const kind = classifyRequest(req.method, req.path);
    if (!kind) return next();

    // Authenticate before any indexing work.
    return isLoggedIn(req, res, async () => {
        if (busy) {
            return res.status(503).json({ success: false, message: "Knowledge operation in progress. Please retry." });
        }
        busy = true;
        if (kind === "community") dirty = true;
        const release = () => { busy = false; };
        // Do not release on an aborted connection: the controller may still be writing.
        // Restart is required if an aborted request never finishes.
        res.once("finish", release);
        try {
            if (kind === "chat" && dirty) {
                await refreshCommunityKnowledge();
                dirty = false;
            }
            next();
        } catch (error) {
            dirty = true;
            console.error("Knowledge refresh failed:", error.name);
            return res.status(503).json({ success: false, message: "Knowledge synchronization failed. Please retry." });
        }
    });
};

module.exports = knowledgeGate;
module.exports.classifyRequest = classifyRequest;
