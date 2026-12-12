import api from "./api";

// ---------------- GET EXPERIENCES ----------------

export const getExperiences = async (params = {}) => {
    const response = await api.get("/experiences", {
        params
    });

    return response.data;
};

// ---------------- GET SINGLE EXPERIENCE ----------------

export const getExperience = async (id) => {
    const response = await api.get(`/experiences/${id}`);

    return response.data;
};

// ---------------- LIKE EXPERIENCE ----------------

export const likeExperience = async (id) => {
    const response = await api.put(`/experiences/${id}/like`);

    return response.data;
};

// ---------------- UNLIKE EXPERIENCE ----------------

export const unlikeExperience = async (id) => {
    const response = await api.delete(`/experiences/${id}/like`);

    return response.data;
};

// ---------------- BOOKMARK EXPERIENCE ----------------

export const bookmarkExperience = async (id) => {
    const response = await api.put(`/experiences/${id}/bookmark`);

    return response.data;
};

// ---------------- REMOVE BOOKMARK ----------------

export const removeBookmark = async (id) => {
    const response = await api.delete(`/experiences/${id}/bookmark`);

    return response.data;
};

// ---------------- GET BOOKMARKS ----------------

export const getBookmarks = async (params = {}) => {
    const response = await api.get("/experiences/bookmarks", {
        params
    });

    return response.data;
};

export const createExperience = async (payload) => (await api.post("/experiences", payload)).data;
export const updateExperience = async (id, payload) => (await api.patch(`/experiences/${id}`, payload)).data;
export const deleteExperience = async (id) => (await api.delete(`/experiences/${id}`)).data;
export const getMyExperiences = async (params) => (await api.get("/experiences/my", { params })).data;

export const uploadAttachments = async (id, files) => {
    const form = new FormData();
    files.forEach(file => form.append("images", file));
    return (await api.post(`/experiences/${id}/attachments`, form, { timeout: 120000 })).data;
};
export const deleteAttachment = async (id, attachmentId) => (await api.delete(`/experiences/${id}/attachments/${attachmentId}`)).data;
