import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";

import ThemeProvider from "./context/ThemeProvider";
import AuthProvider from "./context/AuthProvider";
import { queryClient } from "./config/query.config";

import App from "./App.jsx";
import "./index.css";

createRoot(document.getElementById("root")).render(
    <StrictMode>
        <BrowserRouter>
            <ThemeProvider>
                <QueryClientProvider client={queryClient}>
                    <AuthProvider>
                        <MotionConfig reducedMotion="user">
                            <App />

                            <Toaster
                                position="top-right"
                                toastOptions={{
                                    duration: 3500,
                                    style: {
                                        background: "var(--app-surface)",
                                        color: "var(--app-text)",
                                        border: "1px solid var(--app-border)",
                                        borderRadius: "12px",
                                        fontSize: "14px",
                                        padding: "12px 16px",
                                        boxShadow: "var(--app-shadow)"
                                    },
                                    success: {
                                        iconTheme: {
                                            primary: "#059669",
                                            secondary: "#ffffff"
                                        }
                                    },
                                    error: {
                                        iconTheme: {
                                            primary: "#dc2626",
                                            secondary: "#ffffff"
                                        }
                                    }
                                }}
                            />
                        </MotionConfig>
                    </AuthProvider>
                </QueryClientProvider>
            </ThemeProvider>
        </BrowserRouter>
    </StrictMode>
);