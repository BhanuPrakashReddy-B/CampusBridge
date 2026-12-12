const jwt = require("jsonwebtoken");
const crypto = require("crypto");

// ---------------- ACCESS TOKEN ----------------

const generateAccessToken = (user) => {
    return jwt.sign(
        {
            id: user._id,
            role: user.role
        },
        process.env.JWT_ACCESS_SECRET,
        {
            expiresIn: process.env.JWT_ACCESS_EXPIRES_IN
        }
    );
};

// ---------------- REFRESH TOKEN ----------------

const generateRefreshToken = (user) => {
    return jwt.sign(
        {
            id: user._id,
            jti: crypto.randomUUID()
        },
        process.env.JWT_REFRESH_SECRET,
        {
            expiresIn: process.env.JWT_REFRESH_EXPIRES_IN
        }
    );
};

// ---------------- VERIFY REFRESH TOKEN ----------------

const verifyRefreshToken = (token) => {
    return jwt.verify(
        token,
        process.env.JWT_REFRESH_SECRET
    );
};

// ---------------- HASH TOKEN ----------------

const hashToken = (token) => {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
};

// ---------------- COOKIE OPTIONS ----------------

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth"
};

const setRefreshTokenCookie = (res, refreshToken) => {
    res.cookie("refreshToken", refreshToken, {
        ...cookieOptions,
        maxAge: 7 * 24 * 60 * 60 * 1000
    });
};

const clearRefreshTokenCookie = (res) => {
    res.clearCookie("refreshToken", cookieOptions);
};

module.exports = {
    generateAccessToken,
    generateRefreshToken,
    verifyRefreshToken,
    hashToken,
    setRefreshTokenCookie,
    clearRefreshTokenCookie
};