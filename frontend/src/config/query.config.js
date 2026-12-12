import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 60 * 1000,
            gcTime: 5 * 60 * 1000,

            refetchOnWindowFocus: false,
            refetchOnReconnect: true,

            retry: (failureCount, error) => {
                const status = error.response?.status;

                if (status >= 400 && status < 500) {
                    return false;
                }

                return failureCount < 1;
            }
        },

        mutations: {
            retry: false
        }
    }
});