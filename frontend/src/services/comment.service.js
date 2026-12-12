import api from "./api";
export const getComments = async (id, page, parent) => (await api.get(`/experiences/${id}/comments${parent ? `/${parent}/replies` : ""}`, { params: { page, limit: 10 } })).data;
export const createComment = async (id, payload) => (await api.post(`/experiences/${id}/comments`, payload)).data;
export const updateComment = async (id, commentId, content) => (await api.patch(`/experiences/${id}/comments/${commentId}`, { content })).data;
export const deleteComment = async (id, commentId) => (await api.delete(`/experiences/${id}/comments/${commentId}`)).data;
