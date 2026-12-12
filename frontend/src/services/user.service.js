import api from "./api";

// ---------------- SEARCH STUDENTS ----------------

export const searchStudents = async (params = {}) => {
    const response = await api.get("/users/search", {
        params
    });

    return response.data;
};

// ---------------- GET STUDENT PROFILE ----------------

export const getStudentProfile = async (id) => {
    const response = await api.get(`/users/${id}`);

    return response.data;
};

// ---------------- GET MY PROFILE ----------------

export const getMyProfile = async () => {
    const response = await api.get("/auth/me");

    return response.data;
};

// ---------------- UPDATE PROFILE ----------------

export const updateProfile = async (data) => {
    const response = await api.patch("/users/profile", data);

    return response.data;
};

// ---------------- UPLOAD AVATAR ----------------

export const uploadAvatar = async (file) => {
    const formData = new FormData();

    formData.append("avatar", file);

    const response = await api.patch(
        "/users/avatar",
        formData
    );

    return response.data;
};

// ---------------- REMOVE AVATAR ----------------

export const removeAvatar = async () => {
    const response = await api.delete("/users/avatar");

    return response.data;
};

// ---------------- UPDATE PRIVACY ----------------

export const updatePrivacy = async (data) => {
    const response = await api.patch("/users/privacy", data);

    return response.data;
};