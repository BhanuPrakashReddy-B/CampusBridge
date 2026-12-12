import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useAuth } from "./useAuth";
import { getErrorMessage } from "../utils/apiError";
import { getAnswers, createAnswer, updateAnswer, deleteAnswer, voteAnswer, voteQuestion, acceptAnswer, unacceptAnswer } from "../services/question.service";

export const useAnswers = (id, page, sort) => {
    const { user } = useAuth();
    const userId = user?._id ?? user?.id;
    return useQuery({
        queryKey: ["questions", "answers", userId, id, page, sort],
        enabled: Boolean(id && userId),
        queryFn: () => getAnswers(id, { page, limit: 10, sort })
    });
};

const useInteraction = (mutationFn, message) => {
    const client = useQueryClient();
    return useMutation({
        mutationFn,
        onSuccess: async () => {
            await client.invalidateQueries({ queryKey: ["questions"] });
            if (message) toast.success(message);
        },
        onError: error => toast.error(getErrorMessage(error, "Unable to complete action"))
    });
};
export const useVoteQuestion = () => useInteraction(({ id, value }) => voteQuestion(id, value));
export const useVoteAnswer = () => useInteraction(({ id, answerId, value }) => voteAnswer(id, answerId, value));
export const useCreateAnswer = () => useInteraction(({ id, content }) => createAnswer(id, content), "Answer posted");
export const useUpdateAnswer = () => useInteraction(({ id, answerId, content }) => updateAnswer(id, answerId, content), "Answer updated");
export const useDeleteAnswer = () => useInteraction(({ id, answerId }) => deleteAnswer(id, answerId), "Answer deleted");
export const useAcceptAnswer = () => useInteraction(({ id, answerId, accepted }) => accepted ? unacceptAnswer(id) : acceptAnswer(id, answerId), "Accepted answer updated");
