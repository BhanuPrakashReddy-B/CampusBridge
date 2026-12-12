import api from "./api";

const BASE = "/admin/knowledge";
const processing = { timeout: 240000 };

export const getKnowledgeStats = async () => (await api.get(`${BASE}/stats`, processing)).data;
export const getKnowledgeSources = async (params) => (await api.get(`${BASE}/sources`, { params })).data;
export const uploadKnowledgePDF = async (file, title) => {
    const form = new FormData();
    form.append("file", file);
    if (title) form.append("title", title);
    return (await api.post(`${BASE}/pdf`, form, processing)).data;
};
export const addKnowledgeWebsite = async (payload) => (await api.post(`${BASE}/website`, payload, processing)).data;
export const reindexKnowledgeSource = async (id) => (await api.post(`${BASE}/sources/${id}/reindex`, {}, processing)).data;
export const deleteKnowledgeSource = async (id) => (await api.delete(`${BASE}/sources/${id}`, processing)).data;
export const syncKnowledge = async (payload) => (await api.post(`${BASE}/community/sync`, payload, processing)).data;
