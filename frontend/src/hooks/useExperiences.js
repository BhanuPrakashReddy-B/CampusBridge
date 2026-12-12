import {
    useInfiniteQuery,
    useQuery,
    useMutation,
    useQueryClient
} from "@tanstack/react-query";

import toast from "react-hot-toast";

import { useAuth } from "./useAuth";
import { getErrorMessage } from "../utils/apiError";
import { normalizeExperience } from "../utils/experienceUtils";

import {
    EXPERIENCE_PAGE_SIZE,
    EXPERIENCE_QUERY_KEYS
} from "../constants/experience.constants";

import {
    getExperiences,
    getExperience,
    getMyExperiences,
    createExperience,
    updateExperience,
    deleteExperience,
    likeExperience,
    unlikeExperience,
    bookmarkExperience,
    removeBookmark
} from "../services/experience.service";

// ---------------- NORMALIZE PAGINATED RESPONSE ----------------

const normalizePage = (response, page, userId) => {
    const data = response.data ?? response;

    const experiences = Array.isArray(data)
        ? data
        : data.experiences ?? data.items;

    if (!Array.isArray(experiences)) {
        throw new Error("Invalid experience response from server");
    }

    const pagination = data.pagination ??
        response.pagination ??
        {};

    const totalPages =
        pagination.totalPages ??
        pagination.pages ??
        data.totalPages;

    const hasMore =
        pagination.hasMore ??
        pagination.hasNextPage ??
        (
            totalPages !== undefined
                ? page < Number(totalPages)
                : experiences.length === EXPERIENCE_PAGE_SIZE
        );

    return {
        experiences: experiences.map((experience) =>
            normalizeExperience(experience, userId)
        ),
        page,
        hasMore
    };
};

// ---------------- INFINITE EXPERIENCE FEED ----------------

export const useExperiences = () => {
    const { user } = useAuth();

    const userId = user?._id ?? user?.id;

    return useInfiniteQuery({
        queryKey: [...EXPERIENCE_QUERY_KEYS.feed, userId],

        queryFn: async ({ pageParam }) => {
            const response = await getExperiences({
                page: pageParam,
                limit: EXPERIENCE_PAGE_SIZE
            });

            return normalizePage(
                response,
                pageParam,
                userId
            );
        },

        initialPageParam: 1,

        getNextPageParam: (lastPage) =>
            lastPage.hasMore
                ? lastPage.page + 1
                : undefined,

        enabled: Boolean(userId),

        staleTime: 30 * 1000,

        refetchOnWindowFocus: false
    });
};

// ---------------- LIKE / UNLIKE MUTATION ----------------

export const useLikeExperience = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, isLiked }) =>
            isLiked
                ? unlikeExperience(id)
                : likeExperience(id),

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: EXPERIENCE_QUERY_KEYS.all
            });
        },

        onError: (error) => {
            toast.error(
                getErrorMessage(error, "Unable to update like")
            );
        }
    });
};

// ---------------- BOOKMARK MUTATION ----------------

export const useBookmarkExperience = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, isBookmarked }) =>
            isBookmarked
                ? removeBookmark(id)
                : bookmarkExperience(id),

        onSuccess: async (_, variables) => {
            await queryClient.invalidateQueries({
                queryKey: EXPERIENCE_QUERY_KEYS.all
            });

            toast.success(
                variables.isBookmarked
                    ? "Bookmark removed"
                    : "Experience saved"
            );
        },

        onError: (error) => {
            toast.error(
                getErrorMessage(error, "Unable to update bookmark")
            );
        }
    });
};
// ---------------- EXPERIENCE MANAGEMENT ----------------
export const useExperienceList = (filters, page, mine = false) => {
    const { user } = useAuth();
    const userId = user?._id ?? user?.id;
    return useQuery({
        queryKey: ["experiences", mine ? "my" : "list", userId, filters, page],
        enabled: Boolean(userId),
        queryFn: async () => {
            const params = { ...filters, page, limit: EXPERIENCE_PAGE_SIZE };
            const response = await (mine ? getMyExperiences(params) : getExperiences(params));
            return normalizePage(response, page, userId);
        }
    });
};

export const useExperience = (id) => {
    const { user } = useAuth();
    const userId = user?._id ?? user?.id;
    return useQuery({
        queryKey: [...EXPERIENCE_QUERY_KEYS.details(id), userId],
        enabled: Boolean(id && userId),
        queryFn: async () => {
            const response = await getExperience(id);
            return normalizeExperience(response.experience, userId);
        }
    });
};

const useExperienceMutation = (mutationFn, message) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn,
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: EXPERIENCE_QUERY_KEYS.all });
            toast.success(message);
        },
        onError: (error) => toast.error(getErrorMessage(error, "Unable to save changes"))
    });
};
export const useCreateExperience = () => useExperienceMutation(createExperience, "Experience published");
export const useUpdateExperience = () => useExperienceMutation(({ id, payload }) => updateExperience(id, payload), "Experience updated");
export const useDeleteExperience = () => useExperienceMutation(deleteExperience, "Experience deleted");
