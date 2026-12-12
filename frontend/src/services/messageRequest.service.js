import api from "./api";

const base = "/message-requests";
export const getRequests = async (direction, params) => (await api.get(`${base}/${direction}`, { params })).data;
export const getRequestCounts = async () => (await api.get(`${base}/counts`)).data;
export const getConnectionStatus = async (userId) => (await api.get(`${base}/status/${userId}`)).data;
export const sendRequest = async (payload) => (await api.post(base, payload)).data;
export const respondToRequest = async (id, action) => (await api.patch(`${base}/${id}/${action}`)).data;
