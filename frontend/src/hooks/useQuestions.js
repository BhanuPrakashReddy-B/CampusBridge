import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useAuth } from "./useAuth";
import { getErrorMessage } from "../utils/apiError";
import { QUESTION_PAGE_SIZE } from "../constants/question.constants";
import { getQuestions, getMyQuestions, getQuestion, createQuestion, updateQuestion, deleteQuestion } from "../services/question.service";

export const useQuestions = (filters, page, mine = false) => {
    const { user } = useAuth();
    const userId = user?._id ?? user?.id;
    return useQuery({
        queryKey: ["questions", mine ? "my" : "list", userId, filters, page],
        enabled: Boolean(userId),
        queryFn: async () => {
            const params = { page, limit: QUESTION_PAGE_SIZE };
            if (!mine) Object.assign(params, Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== "")));
            const response = await (mine ? getMyQuestions(params) : getQuestions(params));
            return { questions: response.questions, pagination: response.pagination };
        }
    });
};

export const useQuestion = (id) => {
    const { user } = useAuth();
    const userId = user?._id ?? user?.id;
    return useQuery({
        queryKey: ["questions", "details", userId, id],
        enabled: Boolean(id && userId),
        queryFn: async () => (await getQuestion(id)).question
    });
};

const useQuestionMutation = (mutationFn, message) => {
    const client = useQueryClient();
    return useMutation({
        mutationFn,
        onSuccess: async () => {
            await client.invalidateQueries({ queryKey: ["questions"] });
            toast.success(message);
        },
        onError: error => toast.error(getErrorMessage(error, "Unable to save question"))
    });
};
export const useCreateQuestion = () => useQuestionMutation(createQuestion, "Question published");
export const useUpdateQuestion = () => useQuestionMutation(({ id, payload }) => updateQuestion(id, payload), "Question updated");
export const useDeleteQuestion = () => useQuestionMutation(deleteQuestion, "Question deleted");
