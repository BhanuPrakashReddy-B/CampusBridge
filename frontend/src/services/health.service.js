import { authApi } from "./api";

export const checkBackendHealth = async () => {
    const response = await authApi.get("/health");

    return response.data;
};