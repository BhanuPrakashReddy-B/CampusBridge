export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const USERNAME_PATTERN = /^[a-z0-9_]+$/;

// ---------------- PASSWORD VALIDATION ----------------

export function validatePassword(password) {
    if (password.length < 8) {
        return "Password must contain at least 8 characters";
    }

    const byteLength = new TextEncoder().encode(password).length;

    if (byteLength > 72) {
        return "Password must not exceed 72 bytes";
    }

    return true;
}

// ---------------- PASSWORD STRENGTH ----------------

export function getPasswordStrength(password = "") {
    if (!password) {
        return {
            score: 0,
            label: "",
            color: "bg-surface-secondary"
        };
    }

    let score = 0;

    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^a-zA-Z0-9]/.test(password)) score++;

    if (password.length < 8 || score <= 1) {
        return {
            score: 1,
            label: "Weak",
            color: "bg-red-500"
        };
    }

    if (score <= 2) {
        return {
            score: 2,
            label: "Fair",
            color: "bg-amber-500"
        };
    }

    if (score <= 3) {
        return {
            score: 3,
            label: "Good",
            color: "bg-blue-500"
        };
    }

    return {
        score: 4,
        label: "Strong",
        color: "bg-emerald-500"
    };
}

// ---------------- REDIRECT VALIDATION ----------------

export function getRedirectPath(from, fallback = "/home") {
    const pathname = from?.pathname;

    if (
        typeof pathname !== "string" ||
        !pathname.startsWith("/") ||
        pathname.startsWith("//") ||
        pathname.includes("\\") ||
        ["/", "/login", "/register"].includes(pathname)
    ) {
        return fallback;
    }

    return `${pathname}${from.search || ""}${from.hash || ""}`;
}