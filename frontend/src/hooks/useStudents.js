import {
    useQuery,
    useMutation,
    useQueryClient
} from "@tanstack/react-query";

import toast from "react-hot-toast";

import { getErrorMessage } from "../utils/apiError";

import {
    STUDENT_PAGE_SIZE,
    STUDENT_QUERY_KEYS
} from "../constants/student.constants";

import {
    searchStudents,
    getStudentProfile,
    getMyProfile,
    updateProfile,
    uploadAvatar,
    removeAvatar,
    updatePrivacy
} from "../services/user.service";

// ---------------- EXTRACT USER ----------------

const extractUser = (response) => {
    const data = response.data ?? response;
    const user = data.user ?? data.student ?? data;

    if (!user?._id && !user?.id) {
        throw new Error("Invalid student profile response");
    }

    return user;
};

// ---------------- SEARCH STUDENTS ----------------

export const useStudents = (filters, page = 1) => {
    return useQuery({
        queryKey: [
            ...STUDENT_QUERY_KEYS.search(filters),
            page
        ],

        queryFn: async () => {
            const params = Object.fromEntries(
                Object.entries(filters).filter(
                    ([, value]) => value !== ""
                )
            );

            const response = await searchStudents({
                ...params,
                page,
                limit: STUDENT_PAGE_SIZE
            });

            const data = response.data ?? response;

            const students = Array.isArray(data)
                ? data
                : data.students ?? data.users ?? data.items;

            if (!Array.isArray(students)) {
                throw new Error("Invalid student search response");
            }

            const pagination =
                data.pagination ??
                response.pagination ??
                {};

            const totalPages =
                pagination.totalPages ??
                pagination.pages ??
                data.totalPages;

            return {
                students,

                total:
                    pagination.total ??
                    pagination.totalUsers ??
                    data.total ??
                    null,

                hasMore:
                    pagination.hasMore ??
                    pagination.hasNextPage ??
                    (
                        totalPages !== undefined
                            ? page < Number(totalPages)
                            : students.length === STUDENT_PAGE_SIZE
                    )
            };
        },

        staleTime: 30000
    });
};

// ---------------- STUDENT PROFILE ----------------

export const useStudentProfile = (id) => {
    return useQuery({
        queryKey: STUDENT_QUERY_KEYS.profile(id),

        queryFn: async () => {
            const response = await getStudentProfile(id);

            return extractUser(response);
        },

        enabled: Boolean(id),
        staleTime: 30000
    });
};

// ---------------- MY PROFILE ----------------

export const useMyProfile = () => {
    return useQuery({
        queryKey: STUDENT_QUERY_KEYS.me,

        queryFn: async () => {
            const response = await getMyProfile();

            return extractUser(response);
        }
    });
};

// ---------------- PROFILE MUTATIONS ----------------

const useProfileMutation = (
    mutationFn,
    successMessage
) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn,

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: STUDENT_QUERY_KEYS.all
            });

            toast.success(successMessage);
        },

        onError: (error) => {
            toast.error(
                getErrorMessage(error, "Something went wrong")
            );
        }
    });
};

export const useUpdateProfile = () => {
    return useProfileMutation(
        updateProfile,
        "Profile updated successfully"
    );
};

export const useUploadAvatar = () => {
    return useProfileMutation(
        uploadAvatar,
        "Profile picture updated"
    );
};

export const useRemoveAvatar = () => {
    return useProfileMutation(
        removeAvatar,
        "Profile picture removed"
    );
};

export const useUpdatePrivacy = () => {
    return useProfileMutation(
        updatePrivacy,
        "Privacy settings updated"
    );
};