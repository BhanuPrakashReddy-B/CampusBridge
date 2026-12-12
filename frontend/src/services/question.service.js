import api from "./api";

export const getQuestions = async (params) => (await api.get("/questions", { params })).data;
export const getMyQuestions = async (params) => (await api.get("/questions/my", { params })).data;
export const getQuestion = async (id) => (await api.get(`/questions/${id}`)).data;
export const createQuestion = async (payload) => (await api.post("/questions", payload)).data;
export const updateQuestion = async (id, payload) => (await api.patch(`/questions/${id}`, payload)).data;
export const deleteQuestion = async (id) => (await api.delete(`/questions/${id}`)).data;

export const voteQuestion = async (id, value) => (await api.put(`/questions/${id}/vote`, { value })).data;
export const getAnswers = async (id, params) => (await api.get(`/questions/${id}/answers`, { params })).data;
export const createAnswer = async (id, content) => (await api.post(`/questions/${id}/answers`, { content })).data;
export const updateAnswer = async (id, answerId, content) => (await api.patch(`/questions/${id}/answers/${answerId}`, { content })).data;
export const deleteAnswer = async (id, answerId) => (await api.delete(`/questions/${id}/answers/${answerId}`)).data;
export const voteAnswer = async (id, answerId, value) => (await api.put(`/questions/${id}/answers/${answerId}/vote`, { value })).data;
export const acceptAnswer = async (id, answerId) => (await api.put(`/questions/${id}/answers/${answerId}/accept`)).data;
export const unacceptAnswer = async (id) => (await api.delete(`/questions/${id}/accepted-answer`)).data;
