import { useInfiniteQuery, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getConversations, getConversation, getMessages, sendMessage, deleteMessage, markRead } from "../services/chat.service";
import { useAuth } from "./useAuth";
import toast from "react-hot-toast";
import { getErrorMessage } from "../utils/apiError";

export function useConversations() {
    const { user } = useAuth();
    return useInfiniteQuery({ queryKey: ["chat", user?._id, "list"], enabled: !!user?._id,
        initialPageParam: 1, queryFn: ({ pageParam }) => getConversations(pageParam),
        getNextPageParam: last => last.pagination.hasNextPage ? last.pagination.currentPage + 1 : undefined,
        refetchInterval: 30000 });
}
export function useConversation(id) {
    const { user } = useAuth();
    return useQuery({ queryKey: ["chat", user?._id, "detail", id], queryFn: () => getConversation(id), enabled: !!id && !!user?._id });
}
export function useMessages(id) {
    const { user } = useAuth();
    return useInfiniteQuery({ queryKey: ["chat", user?._id, "messages", id], enabled: !!id && !!user?._id,
        initialPageParam: null, queryFn: ({ pageParam }) => getMessages(id, pageParam),
        getNextPageParam: last => last.pagination.hasMore ? last.pagination.nextCursor : undefined,
        refetchInterval: 30000 });
}
export function useChatActions(id) {
    const client = useQueryClient();
    const { user } = useAuth();
    const refresh = () => client.invalidateQueries({ queryKey: ["chat", user?._id] });
    const onError = error => toast.error(getErrorMessage(error));
    const send = useMutation({ mutationFn: content => sendMessage(id, content), onSuccess: refresh, onError });
    const remove = useMutation({ mutationFn: messageId => deleteMessage(id, messageId), onSuccess: refresh, onError });
    const read = useMutation({ mutationFn: messageId => markRead(id, messageId), onSuccess: refresh });
    return { send, remove, read };
}
