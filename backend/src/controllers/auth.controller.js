const bcrypt = require("bcryptjs");

const userModel = require("../models/user.model");

const {
    generateAccessToken,
    generateRefreshToken,
    verifyRefreshToken,
    hashToken,
    setRefreshTokenCookie,
    clearRefreshTokenCookie
} = require("../utils/token");

// ---------------- REGISTER USER ----------------

const registerUser = async (req, res) => {
    try {
        const {
            name,
            username,
            email,
            password,
            department,
            graduationYear
        } = req.body;

        const existingEmail = await userModel.findOne({ email });

        if (existingEmail) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered"
            });
        }

        const existingUsername = await userModel.findOne({
            username
        });

        if (existingUsername) {
            return res.status(409).json({
                success: false,
                message: "Username is already taken"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = new userModel({
            name,
            username,
            email,
            password: hashedPassword,
            department,
            graduationYear
        });

        const accessToken = generateAccessToken(user);
        const refreshToken = generateRefreshToken(user);

        user.refreshToken = hashToken(refreshToken);

        await user.save();

        setRefreshTokenCookie(res, refreshToken);

        return res.status(201).json({
            success: true,
            message: "User registered successfully",
            accessToken,
            user: {
                _id: user._id,
                name: user.name,
                username: user.username,
                email: user.email,
                role: user.role,
                department: user.department,
                graduationYear: user.graduationYear,
                avatar: user.avatar,
                isVerified: user.isVerified
            }
        });

    } catch (error) {
        console.error("Registration error:", error.message);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email or username already exists"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// ---------------- LOGIN USER ----------------

const loginUser = async (req, res) => {
    try {
        const { identifier, password } = req.body;

        const user = await userModel.findOne({
            $or: [
                { email: identifier },
                { username: identifier }
            ]
        }).select("+password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid username, email or password"
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid username, email or password"
            });
        }

        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: "Your account has been deactivated"
            });
        }

        const accessToken = generateAccessToken(user);
        const refreshToken = generateRefreshToken(user);

        // Ensure credentials have not changed during login

        const result = await userModel.updateOne(
            {
                _id: user._id,
                password: user.password,
                isActive: true
            },
            {
                $set: {
                    refreshToken: hashToken(refreshToken)
                }
            }
        );

        if (result.matchedCount === 0) {
            return res.status(401).json({
                success: false,
                message: "Account changed. Please login again"
            });
        }

        setRefreshTokenCookie(res, refreshToken);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            accessToken,
            user: {
                name: user.name,
                username: user.username,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// ---------------- GET CURRENT USER ----------------

const getCurrentUser = (req, res) => {
    const user = req.user;

    return res.status(200).json({
        success: true,
        user: {
            _id: user._id,
            name: user.name,
            username: user.username,
            email: user.email,
            role: user.role,
            department: user.department,
            graduationYear: user.graduationYear,
            avatar: user.avatar,
            bio: user.bio,
            skills: user.skills,
            placementStatus: user.placementStatus,
            company: user.company,
            jobRole: user.jobRole,
            linkedin: user.linkedin,
            github: user.github,
            isVerified: user.isVerified,
            isActive: user.isActive,
            allowMessageRequests: user.allowMessageRequests,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt
        }
    });
};

// ---------------- REFRESH ACCESS TOKEN ----------------

const refreshAccessToken = async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            return res.status(401).json({
                success: false,
                message: "Refresh token is required"
            });
        }

        // Verify refresh token

        const decoded = verifyRefreshToken(refreshToken);

        // Find user

        const user = await userModel
            .findById(decoded.id)
            .select("+refreshToken");

        if (!user) {
            clearRefreshTokenCookie(res);

            return res.status(401).json({
                success: false,
                message: "User no longer exists"
            });
        }

        if (!user.isActive) {
            clearRefreshTokenCookie(res);

            return res.status(403).json({
                success: false,
                message: "Your account has been deactivated"
            });
        }

        // Compare refresh token hash

        const hashedRefreshToken = hashToken(refreshToken);

        if (
            !user.refreshToken ||
            user.refreshToken !== hashedRefreshToken
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid or revoked refresh token"
            });
        }

        // Generate new tokens

        const newAccessToken = generateAccessToken(user);
        const newRefreshToken = generateRefreshToken(user);

        // Rotate refresh token atomically

        const result = await userModel.updateOne(
            {
                _id: user._id,
                refreshToken: hashedRefreshToken,
                isActive: true
            },
            {
                $set: {
                    refreshToken: hashToken(newRefreshToken)
                }
            }
        );

        if (result.matchedCount === 0) {
            return res.status(401).json({
                success: false,
                message: "Refresh token is no longer valid"
            });
        }

        // Set new refresh token cookie

        setRefreshTokenCookie(res, newRefreshToken);

        return res.status(200).json({
            success: true,
            message: "Access token refreshed successfully",
            accessToken: newAccessToken
        });

    } catch (error) {
        if (
            error.name === "TokenExpiredError" ||
            error.name === "JsonWebTokenError" ||
            error.name === "NotBeforeError"
        ) {
            clearRefreshTokenCookie(res);

            return res.status(401).json({
                success: false,
                message: "Invalid or expired refresh token"
            });
        }

        console.error("Refresh token error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// ---------------- LOGOUT USER ----------------

const logoutUser = async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (refreshToken) {
            let decoded;

            try {
                decoded = verifyRefreshToken(refreshToken);

            } catch (error) {
                if (
                    error.name !== "TokenExpiredError" &&
                    error.name !== "JsonWebTokenError" &&
                    error.name !== "NotBeforeError"
                ) {
                    throw error;
                }
            }

            if (decoded) {
                await userModel.updateOne(
                    {
                        _id: decoded.id,
                        refreshToken: hashToken(refreshToken)
                    },
                    {
                        $set: {
                            refreshToken: null
                        }
                    }
                );
            }
        }

        clearRefreshTokenCookie(res);

        return res.status(200).json({
            success: true,
            message: "Logout successful"
        });

    } catch (error) {
        console.error("Logout error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// ---------------- CHANGE PASSWORD ----------------

const changePassword = async (req, res) => {
    try {
        const {
            currentPassword,
            newPassword
        } = req.body;

        const user = await userModel
            .findById(req.user._id)
            .select("+password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        // Verify current password

        const isPasswordValid = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(400).json({
                success: false,
                message: "Current password is incorrect"
            });
        }

        // Hash new password

        const hashedPassword = await bcrypt.hash(
            newPassword,
            12
        );

        // Update password and revoke refresh token

        const result = await userModel.updateOne(
            {
                _id: user._id,
                password: user.password,
                isActive: true
            },
            {
                $set: {
                    password: hashedPassword,
                    refreshToken: null
                }
            }
        );

        if (result.matchedCount === 0) {
            return res.status(409).json({
                success: false,
                message: "Account changed. Please login again"
            });
        }

        clearRefreshTokenCookie(res);

        return res.status(200).json({
            success: true,
            message: "Password changed successfully. Please login again"
        });

    } catch (error) {
        console.error("Change password error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

module.exports = {
    registerUser,
    loginUser,
    getCurrentUser,
    refreshAccessToken,
    logoutUser,
    changePassword
};