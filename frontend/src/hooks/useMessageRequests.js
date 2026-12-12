import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useAuth } from "./useAuth";
import { getErrorMessage } from "../utils/apiError";
import { getRequests, getRequestCounts, getConnectionStatus, sendRequest, respondToRequest } from "../services/messageRequest.service";

export const useMessageRequests = (direction, status, page) => {
    const { user } = useAuth();
    return useQuery({
        queryKey: ["messageRequests", user?._id, direction, status, page],
        enabled: Boolean(user?._id),
        queryFn: () => getRequests(direction, { page, limit: 10, ...(status ? { status } : {}) }),
        refetchInterval: 30000
    });
};

export const useRequestCounts = () => {
    const { user } = useAuth();
    return useQuery({
        queryKey: ["messageRequests", user?._id, "counts"],
        enabled: Boolean(user?._id),
        queryFn: getRequestCounts,
        refetchInterval: 30000
    });
};

export const useConnectionStatus = (id) => {
    const { user } = useAuth();
    return useQuery({
        queryKey: ["messageRequests", user?._id, "status", id],
        enabled: Boolean(id && user?._id && id !== user._id),
        queryFn: () => getConnectionStatus(id),
        refetchInterval: 30000
    });
};

const useRequestMutation = (mutationFn) => {
    const client = useQueryClient();
    return useMutation({
        mutationFn,
        onSuccess: async (data) => {
            await client.invalidateQueries({ queryKey: ["messageRequests"] });
            toast.success(data.message || "Request updated");
        },
        onError: error => toast.error(getErrorMessage(error))
    });
};
export const useSendRequest = () => useRequestMutation(sendRequest);
export const useRespondToRequest = () => useRequestMutation(({ id, action }) => respondToRequest(id, action));
