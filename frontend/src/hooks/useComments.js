import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { getComments, createComment, updateComment, deleteComment } from "../services/comment.service";
import { getErrorMessage } from "../utils/apiError";

export const useComments = (id, page, parent = null, enabled = true) => useQuery({
    queryKey: ["comments", id, parent, page],
    queryFn: () => getComments(id, page, parent),
    enabled: Boolean(id && enabled)
});

export const useCommentMutation = id => {
    const client = useQueryClient();
    return useMutation({
        mutationFn: ({ action, commentId, content, parentComment }) => {
            if (action === "delete") return deleteComment(id, commentId);
            if (action === "edit") return updateComment(id, commentId, content);
            return createComment(id, { content, ...(parentComment ? { parentComment } : {}) });
        },
        onSuccess: async () => {
            await Promise.all([client.invalidateQueries({ queryKey: ["comments", id] }), client.invalidateQueries({ queryKey: ["experiences"] })]);
        },
        onError: error => toast.error(getErrorMessage(error, "Unable to save comment"))
    });
};
