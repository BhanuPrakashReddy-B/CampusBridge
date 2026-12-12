import { useEffect, useRef } from "react";

export const useInfiniteScroll = ({
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    enabled = true
}) => {
    const observerRef = useRef(null);

    useEffect(() => {
        const element = observerRef.current;

        if (
            !element ||
            !enabled ||
            !hasNextPage ||
            isFetchingNextPage ||
            typeof IntersectionObserver === "undefined"
        ) {
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                const entry = entries[0];

                if (entry.isIntersecting) {
                    observer.disconnect();
                    fetchNextPage();
                }
            },
            {
                root: null,
                rootMargin: "200px",
                threshold: 0
            }
        );

        observer.observe(element);

        return () => {
            observer.disconnect();
        };

    }, [
        enabled,
        hasNextPage,
        isFetchingNextPage,
        fetchNextPage
    ]);

    return observerRef;
};