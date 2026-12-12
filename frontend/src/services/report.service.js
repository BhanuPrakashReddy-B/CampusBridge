import api from "./api";
export const createReport = async payload => (await api.post("/reports", payload)).data;
