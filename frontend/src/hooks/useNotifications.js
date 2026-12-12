import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useAuth } from "./useAuth";
import { getErrorMessage } from "../utils/apiError";
import { getNotifications, getUnreadCount, markNotificationRead, markAllNotificationsRead, deleteNotification, clearReadNotifications } from "../services/notification.service";

export function useUnreadNotifications() {
    const { user } = useAuth();
    return useQuery({ queryKey: ["notifications", user?._id, "count"], enabled: Boolean(user?._id), queryFn: getUnreadCount, select: data => data.unreadCount, refetchInterval: 30000, staleTime: 15000 });
}

export function useNotifications(status, page) {
    const { user } = useAuth();
    return useQuery({ queryKey: ["notifications", user?._id, status, page], enabled: Boolean(user?._id), queryFn: () => getNotifications({ status, page, limit: 10 }), refetchInterval: 30000 });
}

function useNotificationMutation(mutationFn) {
    const client = useQueryClient();
    const { user } = useAuth();
    return useMutation({ mutationFn, onSuccess: () => client.invalidateQueries({ queryKey: ["notifications", user?._id] }), onError: error => toast.error(getErrorMessage(error)) });
}

export function useNotificationActions() {
    const read = useNotificationMutation(markNotificationRead);
    const readAll = useNotificationMutation(markAllNotificationsRead);
    const remove = useNotificationMutation(deleteNotification);
    const clear = useNotificationMutation(clearReadNotifications);
    return { read, readAll, remove, clear };
}
