import api from "./api";

export const getDashboard = async () => (await api.get("/admin/dashboard")).data;
export const getRegistrations = async () => (await api.get("/admin/analytics/registrations")).data;
export const getDepartments = async () => (await api.get("/admin/analytics/departments")).data;
export const getModerationStats = async () => (await api.get("/admin/reports/stats")).data;
export const getUsers = async (params) => (await api.get("/admin/users", { params })).data;
export const getUser = async (id) => (await api.get(`/admin/users/${id}`)).data;
export const updateUserStatus = async (id, isActive) => (await api.patch(`/admin/users/${id}/status`, { isActive })).data;
export const verifyUser = async (id, isVerified) => (await api.patch(`/admin/users/${id}/verify`, { isVerified })).data;
export const getReports = async (params) => (await api.get("/admin/reports", { params })).data;
export const getReport = async (id) => (await api.get(`/admin/reports/${id}`)).data;
export const reviewReport = async (id, payload) => (await api.patch(`/admin/reports/${id}/review`, payload)).data;
