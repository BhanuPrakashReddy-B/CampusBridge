import axios from "axios";
import { API_URL } from "../config/app.config";
import {
    getAccessToken,
    setAccessToken,
    clearAccessToken
} from "../utils/token";

const api = axios.create({
    baseURL: API_URL,
    withCredentials: true,
    timeout: 30000
});

export const authApi = axios.create({
    baseURL: API_URL,
    withCredentials: true,
    timeout: 30000
});

let refreshPromise = null;

// ---------------- REFRESH ACCESS TOKEN ----------------

export const refreshAccessToken = async () => {
    if (!refreshPromise) {
        refreshPromise = authApi.post("/auth/refresh")
            .then((response) => {
                const data = response.data.data || response.data;
                const token = data.accessToken;

                if (!token) {
                    throw new Error("Access token missing from refresh response");
                }

                setAccessToken(token);

                return token;
            })
            .catch((error) => {
                if ([401, 403].includes(error.response?.status)) {
                    clearAccessToken();

                    window.dispatchEvent(
                        new Event("auth:session-expired")
                    );
                }

                throw error;
            })
            .finally(() => {
                refreshPromise = null;
            });
    }

    return refreshPromise;
};

// ---------------- REQUEST INTERCEPTOR ----------------

api.interceptors.request.use(
    (config) => {
        const token = getAccessToken();

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// ---------------- RESPONSE INTERCEPTOR ----------------

api.interceptors.response.use(
    (response) => response,

    async (error) => {
        const originalRequest = error.config;

        if (
            error.response?.status !== 401 ||
            !originalRequest ||
            originalRequest._retry ||
            originalRequest.skipAuthRefresh ||
            !getAccessToken()
        ) {
            return Promise.reject(error);
        }

        originalRequest._retry = true;

        try {
            const currentToken = getAccessToken();

            const previousAuthorization =
                originalRequest.headers?.Authorization;

            const token =
                previousAuthorization !== `Bearer ${currentToken}`
                    ? currentToken
                    : await refreshAccessToken();

            originalRequest.headers.Authorization = `Bearer ${token}`;

            return api(originalRequest);
        } catch (refreshError) {
            return Promise.reject(refreshError);
        }
    }
);

export default api;