import { useEffect, useState } from "react";
import { AuthContext } from "./AuthContext";
import { queryClient } from "../config/query.config";
import { clearAccessToken } from "../utils/token";

import {
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser,
    restoreSession
} from "../services/auth.service";

let sessionPromise = null;

const initializeSession = () => {
    if (!sessionPromise) {
        sessionPromise = restoreSession()
            .finally(() => {
                sessionPromise = null;
            });
    }

    return sessionPromise;
};

export default function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [sessionError, setSessionError] = useState(null);

    // ---------------- RESTORE SESSION ----------------

    useEffect(() => {
        let active = true;

        initializeSession()
            .then((currentUser) => {
                if (active) {
                    setUser(currentUser);
                }
            })
            .catch((error) => {
                if (!active) return;

                setUser(null);

                if (![401, 403].includes(error.response?.status)) {
                    setSessionError(error);
                }
            })
            .finally(() => {
                if (active) {
                    setIsLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, []);

    // ---------------- SESSION EXPIRATION ----------------

    useEffect(() => {
        const handleSessionExpired = () => {
            clearAccessToken();
            setUser(null);
            queryClient.clear();
        };

        window.addEventListener(
            "auth:session-expired",
            handleSessionExpired
        );

        return () => {
            window.removeEventListener(
                "auth:session-expired",
                handleSessionExpired
            );
        };
    }, []);

    // ---------------- LOGIN ----------------

    const login = async (credentials) => {
        setIsSubmitting(true);

        try {
            const data = await loginUser(credentials);

            queryClient.clear();

            const currentUser = data.user || await getCurrentUser();

            setUser(currentUser);
            setSessionError(null);

            return currentUser;
        } catch (error) {
            clearAccessToken();
            setUser(null);

            throw error;
        } finally {
            setIsSubmitting(false);
        }
    };

    // ---------------- REGISTER ----------------

    const register = async (userData) => {
        setIsSubmitting(true);

        try {
            return await registerUser(userData);
        } finally {
            setIsSubmitting(false);
        }
    };

    // ---------------- LOGOUT ----------------

    const logout = async () => {
        setIsSubmitting(true);

        try {
            await logoutUser();

            clearAccessToken();
            setUser(null);
            setSessionError(null);
            queryClient.clear();
        } finally {
            setIsSubmitting(false);
        }
    };

    // ---------------- REFRESH USER PROFILE ----------------

    const refreshUser = async () => {
        const currentUser = await getCurrentUser();

        setUser(currentUser);

        return currentUser;
    };

    // ---------------- RETRY SESSION RESTORATION ----------------

    const retrySession = async () => {
        setIsLoading(true);
        setSessionError(null);

        try {
            const currentUser = await initializeSession();

            setUser(currentUser);

            return currentUser;
        } catch (error) {
            setUser(null);

            if (![401, 403].includes(error.response?.status)) {
                setSessionError(error);
            }

            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    // ---------------- UPDATE LOCAL USER ----------------

    const updateUser = (updatedFields) => {
        setUser((previousUser) => {
            if (!previousUser) return null;

            return {
                ...previousUser,
                ...updatedFields
            };
        });
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                isLoading,
                isSubmitting,
                sessionError,
                isAuthenticated: Boolean(user),
                isAdmin: user?.role === "admin",
                login,
                register,
                logout,
                refreshUser,
                retrySession,
                updateUser
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}