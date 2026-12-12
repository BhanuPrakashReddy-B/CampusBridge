import { useEffect, useState, useRef, useCallback } from "react";
import { io } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../hooks/useAuth";
import { SOCKET_URL } from "../config/app.config";
import { getAccessToken } from "../utils/token";
import { refreshAccessToken } from "../services/api";
import { ChatContext } from "./ChatContext";

export default function ChatProvider({ children }) {
    const { user } = useAuth();
    const client = useQueryClient();
    const socketRef = useRef(null);
    const [connected, setConnected] = useState(false);
    const [online, setOnline] = useState([]);
    const [typing, setTyping] = useState({});
    const userId = user?._id;
    const role = user?.role;

    useEffect(() => {
        if (!userId || role !== "student") return;
        let active = true;
        let refreshing = false;
        const socket = io(SOCKET_URL, { autoConnect: false, auth: callback => callback({ token: getAccessToken() }), withCredentials: true });
        socketRef.current = socket;
        const refreshNotifications = () => client.invalidateQueries({ queryKey: ["notifications", userId] });
        for (const event of ["notification:new", "notification:read", "notification:read-all", "notification:deleted", "notification:cleared"]) socket.on(event, refreshNotifications);
        const refreshChat = () => client.invalidateQueries({ queryKey: ["chat", userId] });
        const refreshRequests = () => {
            client.invalidateQueries({ queryKey: ["messageRequests", userId] });
            refreshChat();
            loadPresence();
        };
        const loadPresence = () => socket.timeout(5000).emit("presence:get", (error, result) => {
            if (active && !error && result?.success) setOnline(result.onlineUsers || []);
        });
        const reconnect = async () => {
            if (!active || refreshing) return;
            refreshing = true;
            try {
                await refreshAccessToken();
                if (active) { socket.disconnect(); socket.connect(); }
            } catch { /* REST session handling remains authoritative. */ }
            finally { refreshing = false; }
        };
        socket.on("connect", () => { setConnected(true); loadPresence(); refreshChat(); refreshNotifications(); });
        socket.on("disconnect", () => { setConnected(false); setOnline([]); setTyping({}); });
        socket.on("auth:expired", reconnect);
        socket.on("connect_error", error => { if (/expired|invalid access token/i.test(error.message)) reconnect(); });
        for (const event of ["message:new", "message:deleted", "message:read"]) socket.on(event, refreshChat);
        for (const event of ["request:new", "request:accepted", "request:rejected", "request:cancelled"]) socket.on(event, refreshRequests);
        socket.on("user:online", ({ userId }) => setOnline(old => [...new Set([...old, userId])]));
        socket.on("user:offline", ({ userId }) => setOnline(old => old.filter(id => id !== userId)));
        socket.on("typing:start", ({ conversationId, socketId }) => setTyping(old => ({ ...old, [conversationId]: [...new Set([...(old[conversationId] || []), socketId])] })));
        socket.on("typing:stop", ({ conversationId, socketId }) => setTyping(old => ({ ...old, [conversationId]: (old[conversationId] || []).filter(id => id !== socketId) })));
        socket.connect();
        return () => { active = false; socket.removeAllListeners(); socket.disconnect(); socketRef.current = null; };
    }, [userId, role, client]);

    const emitTyping = useCallback((id, isTyping) => {
        if (socketRef.current?.connected) socketRef.current.emit(isTyping ? "typing:start" : "typing:stop", { conversationId: id });
    }, []);
    return <ChatContext.Provider value={{ connected, online, typing, emitTyping }}>{children}</ChatContext.Provider>;
}
