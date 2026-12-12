import api from "./api";

export const getConversations = async (page) => (await api.get("/conversations", { params: { page, limit: 20 } })).data;
export const getConversation = async (id) => (await api.get(`/conversations/${id}`)).data.conversation;
export const getMessages = async (id, before) => (await api.get(`/conversations/${id}/messages`, { params: { limit: 30, ...(before ? { before } : {}) } })).data;
export const sendMessage = async (id, content) => (await api.post(`/conversations/${id}/messages`, { content })).data;
export const markRead = async (id, messageId) => (await api.patch(`/conversations/${id}/read`, { messageId })).data;
export const deleteMessage = async (id, messageId) => (await api.delete(`/conversations/${id}/messages/${messageId}`)).data;
