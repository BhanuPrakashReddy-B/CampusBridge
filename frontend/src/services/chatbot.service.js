import api from './api';

export const getChatbotStatus = async () => (await api.get('/chatbot/status')).data;
export const getAIConversations = async (page) => (await api.get('/chatbot/conversations', { params: { page, limit: 20 } })).data;
export const createAIConversation = async () => (await api.post('/chatbot/conversations', {})).data;
export const renameAIConversation = async (id, title) => (await api.patch(`/chatbot/conversations/${id}`, { title })).data;
export const deleteAIConversation = async (id) => (await api.delete(`/chatbot/conversations/${id}`)).data;
export const getAIMessages = async (id, before) => (await api.get(`/chatbot/conversations/${id}/messages`, { params: { limit: 30, before } })).data;
export const sendAIMessage = async (id, question) => (await api.post(`/chatbot/conversations/${id}/messages`, { question }, { timeout: 240000 })).data;
