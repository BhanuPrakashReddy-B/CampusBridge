export const getErrorMessage = (
    error,
    fallback = "Something went wrong. Please try again."
) => {
    if (!error) {
        return fallback;
    }

    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
        return "The request timed out. Please try again.";
    }

    if (error.code === "ERR_NETWORK") {
        return "Unable to connect to the server.";
    }

    const response = error.response;
    const data = response?.data;

    if (Array.isArray(data?.errors) && data.errors.length > 0) {
        return data.errors[0].message ||
            data.errors[0].msg ||
            fallback;
    }

    if (typeof data?.message === "string") {
        return data.message;
    }

    switch (response?.status) {
        case 400:
            return "Invalid request. Please check your input.";

        case 401:
            return "Authentication required.";

        case 403:
            return "You do not have permission to perform this action.";

        case 404:
            return "The requested resource was not found.";

        case 409:
            return "This action conflicts with existing data.";

        case 429:
            return "Too many requests. Please try again later.";

        case 500:
            return "An internal server error occurred.";

        case 503:
            return "The service is temporarily unavailable.";

        default:
            return fallback;
    }
};

export const getFieldErrors = (error) => {
    const errors = error.response?.data?.errors;

    if (!Array.isArray(errors)) {
        return {};
    }

    const fieldErrors = {};

    errors.forEach((item) => {
        const field = item.path || item.field || item.param;
        const message = item.message || item.msg;

        if (field && message && !fieldErrors[field]) {
            fieldErrors[field] = message;
        }
    });

    return fieldErrors;
};