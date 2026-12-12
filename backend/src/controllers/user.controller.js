const userModel = require("../models/user.model");

const PUBLIC_PROFILE_FIELDS =
    "name username department graduationYear avatar bio skills " +
    "placementStatus company jobRole linkedin github isVerified " +
    "allowMessageRequests createdAt";

// ---------------- ESCAPE REGEX ----------------

const escapeRegex = (value) => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// ---------------- UPDATE PROFILE ----------------

const updateProfile = async (req, res) => {
    try {
        const allowedFields = [
            "name",
            "username",
            "department",
            "graduationYear",
            "bio",
            "skills",
            "placementStatus",
            "company",
            "jobRole",
            "linkedin",
            "github"
        ];

        const updates = {};

        // Accept only permitted fields

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid fields provided for update"
            });
        }

        // Check username availability

        if (updates.username) {
            const existingUser = await userModel.findOne({
                username: updates.username,
                _id: { $ne: req.user._id }
            });

            if (existingUser) {
                return res.status(409).json({
                    success: false,
                    message: "Username is already taken"
                });
            }
        }

        // Remove duplicate skills

        if (updates.skills) {
            const uniqueSkills = new Map();

            for (const skill of updates.skills) {
                const normalizedSkill = skill.toLowerCase();

                if (!uniqueSkills.has(normalizedSkill)) {
                    uniqueSkills.set(normalizedSkill, skill);
                }
            }

            updates.skills = Array.from(uniqueSkills.values());
        }

        // Update user profile

        const updatedUser = await userModel.findOneAndUpdate(
            {
                _id: req.user._id,
                isActive: true
            },
            {
                $set: updates
            },
            {
                new: true,
                runValidators: true
            }
        ).select(
            PUBLIC_PROFILE_FIELDS + " email role isActive updatedAt"
        );

        if (!updatedUser) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user: updatedUser
        });

    } catch (error) {
        console.error("Update profile error:", error.message);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Username is already taken"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// ---------------- GET USER PROFILE ----------------

const getUserProfile = async (req, res) => {
    try {
        const { id } = req.params;

        const user = await userModel.findOne({
            _id: id,
            isActive: true
        }).select(PUBLIC_PROFILE_FIELDS);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        let relation = "batchmate";

        if (user._id.equals(req.user._id)) {
            relation = "self";

        } else if (
            user.graduationYear < req.user.graduationYear
        ) {
            relation = "senior";

        } else if (
            user.graduationYear > req.user.graduationYear
        ) {
            relation = "junior";
        }

        return res.status(200).json({
            success: true,
            user,
            relation
        });

    } catch (error) {
        console.error("Get user profile error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// ---------------- SEARCH USERS ----------------

const searchUsers = async (req, res) => {
    try {
        const {
            search,
            department,
            graduationYear,
            company,
            skill,
            placementStatus,
            relation
        } = req.query;

        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;

        const skip = (page - 1) * limit;

        const filter = {
            _id: { $ne: req.user._id },
            isActive: true,
            role: "student"
        };

        // Search by name or username

        if (search) {
            const searchRegex = new RegExp(
                escapeRegex(search),
                "i"
            );

            filter.$or = [
                { name: searchRegex },
                { username: searchRegex }
            ];
        }

        // Filter by department

        if (department) {
            filter.department = new RegExp(
                `^${escapeRegex(department)}$`,
                "i"
            );
        }

        // Filter by company

        if (company) {
            filter.company = new RegExp(
                escapeRegex(company),
                "i"
            );
        }

        // Filter by skill

        if (skill) {
            filter.skills = new RegExp(
                `^${escapeRegex(skill)}$`,
                "i"
            );
        }

        // Filter by placement status

        if (placementStatus) {
            filter.placementStatus = placementStatus;
        }

        // Filter by graduation year

        const yearFilters = [];

        if (graduationYear) {
            yearFilters.push({
                graduationYear: Number(graduationYear)
            });
        }

        // Filter by student relationship

        if (relation === "senior") {
            yearFilters.push({
                graduationYear: {
                    $lt: req.user.graduationYear
                }
            });
        }

        if (relation === "junior") {
            yearFilters.push({
                graduationYear: {
                    $gt: req.user.graduationYear
                }
            });
        }

        if (relation === "batchmate") {
            yearFilters.push({
                graduationYear: req.user.graduationYear
            });
        }

        if (yearFilters.length > 0) {
            filter.$and = yearFilters;
        }

        // Retrieve users and total count

        const [users, totalUsers] = await Promise.all([
            userModel.find(filter)
                .select(PUBLIC_PROFILE_FIELDS)
                .sort({ graduationYear: 1, _id: 1 })
                .skip(skip)
                .limit(limit)
                .lean(),

            userModel.countDocuments(filter)
        ]);

        // Determine relation for each student

        const formattedUsers = users.map((user) => {
            let relation = "batchmate";

            if (user.graduationYear < req.user.graduationYear) {
                relation = "senior";

            } else if (
                user.graduationYear > req.user.graduationYear
            ) {
                relation = "junior";
            }

            return {
                ...user,
                relation
            };
        });

        return res.status(200).json({
            success: true,
            users: formattedUsers,
            pagination: {
                currentPage: page,
                limit,
                totalUsers,
                totalPages: Math.ceil(totalUsers / limit),
                hasNextPage: page * limit < totalUsers,
                hasPreviousPage: page > 1
            }
        });

    } catch (error) {
        console.error("Search users error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// ---------------- UPDATE PRIVACY SETTINGS ----------------

const updatePrivacySettings = async (req, res) => {
    try {
        const { allowMessageRequests } = req.body;

        const user = await userModel.findOneAndUpdate(
            {
                _id: req.user._id,
                isActive: true
            },
            {
                $set: {
                    allowMessageRequests
                }
            },
            {
                new: true,
                runValidators: true
            }
        ).select("allowMessageRequests");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Privacy settings updated successfully",
            settings: {
                allowMessageRequests: user.allowMessageRequests
            }
        });

    } catch (error) {
        console.error("Update privacy error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

module.exports = {
    updateProfile,
    getUserProfile,
    searchUsers,
    updatePrivacySettings
};