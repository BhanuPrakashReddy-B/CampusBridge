import api, {
    authApi,
    refreshAccessToken
} from "./api";

import {
    setAccessToken,
    clearAccessToken
} from "../utils/token";

// ---------------- REGISTER ----------------

export const registerUser = async (userData) => {
    const response = await authApi.post(
        "/auth/register",
        userData
    );

    return response.data.data || response.data;
};

// ---------------- LOGIN ----------------

export const loginUser = async (credentials) => {
    const response = await authApi.post(
        "/auth/login",
        credentials
    );

    const data = response.data.data || response.data;

    if (!data.accessToken) {
        throw new Error("Access token missing from login response");
    }

    setAccessToken(data.accessToken);

    return data;
};

// ---------------- CURRENT USER ----------------

export const getCurrentUser = async () => {
    const response = await api.get("/auth/me");

    const data = response.data.data || response.data;

    return data.user || data;
};

// ---------------- RESTORE SESSION ----------------

export const restoreSession = async () => {
    await refreshAccessToken();

    return getCurrentUser();
};

// ---------------- LOGOUT ----------------

export const logoutUser = async () => {
    const response = await api.post("/auth/logout");

    clearAccessToken();

    return response.data;
};

// ---------------- CHANGE PASSWORD ----------------

export const changePassword = async (passwordData) => {
    const response = await api.post(
        "/auth/change-password",
        passwordData,
        { skipAuthRefresh: true }
    );

    return response.data;
};