const userModel =
    require("../models/user.model");

const experienceModel =
    require("../models/experience.model");

const commentModel =
    require("../models/comment.model");

const questionModel =
    require("../models/question.model");

const answerModel =
    require("../models/answer.model");

const messageRequestModel =
    require("../models/messageRequest.model");

const conversationModel =
    require("../models/conversation.model");

const messageModel =
    require("../models/message.model");

const USER_FIELDS =
    "name username email role department graduationYear " +
    "avatar bio skills placementStatus company jobRole " +
    "linkedin github isVerified isActive " +
    "allowMessageRequests createdAt updatedAt";

// ---------------- ESCAPE REGEX ----------------

const escapeRegex = (value) => {
    return value.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
    );
};

// ---------------- GET DASHBOARD STATISTICS ----------------

const getDashboardStats = async (req, res) => {
    try {
        const studentFilter = {
            role: "student"
        };

        const [
            totalStudents,
            activeStudents,
            verifiedStudents,
            totalExperiences,
            totalComments,
            totalQuestions,
            totalAnswers,
            solvedQuestions,
            totalConversations,
            totalMessages,
            pendingRequests,
            placementData
        ] = await Promise.all([
            userModel.countDocuments(
                studentFilter
            ),

            userModel.countDocuments({
                ...studentFilter,
                isActive: true
            }),

            userModel.countDocuments({
                ...studentFilter,
                isVerified: true
            }),

            experienceModel.countDocuments(),

            commentModel.countDocuments({
                isDeleted: false
            }),

            questionModel.countDocuments(),

            answerModel.countDocuments(),

            questionModel.countDocuments({
                acceptedAnswer: {
                    $exists: true,
                    $ne: null
                }
            }),

            conversationModel.countDocuments(),

            messageModel.countDocuments({
                isDeleted: false
            }),

            messageRequestModel.countDocuments({
                status: "pending"
            }),

            userModel.aggregate([
                {
                    $match: studentFilter
                },

                {
                    $group: {
                        _id: "$placementStatus",

                        count: {
                            $sum: 1
                        }
                    }
                }
            ])
        ]);

        const placementStats = {
            not_placed: 0,
            internship: 0,
            placed: 0
        };

        for (const item of placementData) {
            if (
                Object.hasOwn(
                    placementStats,
                    item._id
                )
            ) {
                placementStats[item._id] =
                    item.count;
            }
        }

        return res.status(200).json({
            success: true,

            stats: {
                users: {
                    totalStudents,
                    activeStudents,

                    inactiveStudents:
                        totalStudents - activeStudents,

                    verifiedStudents,

                    unverifiedStudents:
                        totalStudents - verifiedStudents
                },

                experiences: {
                    totalExperiences,
                    totalComments
                },

                community: {
                    totalQuestions,
                    totalAnswers,
                    solvedQuestions,

                    unsolvedQuestions:
                        totalQuestions - solvedQuestions
                },

                messaging: {
                    totalConversations,
                    totalMessages,
                    pendingRequests
                },

                placements: placementStats
            }
        });

    } catch (error) {
        console.error(
            "Dashboard statistics error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve dashboard statistics"
        });
    }
};

// ---------------- GET REGISTRATION ANALYTICS ----------------

const getRegistrationAnalytics = async (req, res) => {
    try {
        const now = new Date();

        // Start of the month, five months ago

        const startDate = new Date(
            Date.UTC(
                now.getUTCFullYear(),
                now.getUTCMonth() - 5,
                1
            )
        );

        const registrations =
            await userModel.aggregate([
                {
                    $match: {
                        role: "student",

                        createdAt: {
                            $gte: startDate,
                            $lte: now
                        }
                    }
                },

                {
                    $group: {
                        _id: {
                            year: {
                                $year: "$createdAt"
                            },

                            month: {
                                $month: "$createdAt"
                            }
                        },

                        count: {
                            $sum: 1
                        }
                    }
                },

                {
                    $sort: {
                        "_id.year": 1,
                        "_id.month": 1
                    }
                }
            ]);

        const registrationMap = new Map();

        for (const item of registrations) {
            const key =
                `${item._id.year}-${item._id.month}`;

            registrationMap.set(
                key,
                item.count
            );
        }

        const analytics = [];

        // Include months with zero registrations

        for (let i = 0; i < 6; i++) {
            const date = new Date(
                Date.UTC(
                    startDate.getUTCFullYear(),
                    startDate.getUTCMonth() + i,
                    1
                )
            );

            const year =
                date.getUTCFullYear();

            const month =
                date.getUTCMonth() + 1;

            const key = `${year}-${month}`;

            analytics.push({
                year,
                month,

                label: date.toLocaleString(
                    "en-US",
                    {
                        month: "short",
                        year: "numeric",
                        timeZone: "UTC"
                    }
                ),

                registrations:
                    registrationMap.get(key) || 0
            });
        }

        return res.status(200).json({
            success: true,
            analytics
        });

    } catch (error) {
        console.error(
            "Registration analytics error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve registration analytics"
        });
    }
};

// ---------------- GET DEPARTMENT STATISTICS ----------------

const getDepartmentStats = async (req, res) => {
    try {
        const departments =
            await userModel.aggregate([
                {
                    $match: {
                        role: "student"
                    }
                },

                {
                    $group: {
                        _id: "$department",

                        totalStudents: {
                            $sum: 1
                        },

                        activeStudents: {
                            $sum: {
                                $cond: [
                                    {
                                        $eq: [
                                            "$isActive",
                                            true
                                        ]
                                    },
                                    1,
                                    0
                                ]
                            }
                        },

                        placedStudents: {
                            $sum: {
                                $cond: [
                                    {
                                        $eq: [
                                            "$placementStatus",
                                            "placed"
                                        ]
                                    },
                                    1,
                                    0
                                ]
                            }
                        }
                    }
                },

                {
                    $project: {
                        _id: 0,

                        department: "$_id",

                        totalStudents: 1,
                        activeStudents: 1,
                        placedStudents: 1
                    }
                },

                {
                    $sort: {
                        totalStudents: -1,
                        department: 1
                    }
                }
            ]);

        return res.status(200).json({
            success: true,
            departments
        });

    } catch (error) {
        console.error(
            "Department statistics error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve department statistics"
        });
    }
};

// ---------------- GET ALL USERS ----------------

const getAllUsers = async (req, res) => {
    try {
        const {
            search,
            department,
            graduationYear,
            status,
            verification,
            placementStatus,
            sort
        } = req.query;

        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 20;

        const skip = (page - 1) * limit;

        const filter = {
            role: "student"
        };

        // Search by name, username or email

        if (search) {
            const regex = new RegExp(
                escapeRegex(search),
                "i"
            );

            filter.$or = [
                {
                    name: regex
                },
                {
                    username: regex
                },
                {
                    email: regex
                }
            ];
        }

        // Department filter

        if (department) {
            filter.department = new RegExp(
                `^${escapeRegex(department)}$`,
                "i"
            );
        }

        // Graduation year filter

        if (graduationYear) {
            filter.graduationYear =
                Number(graduationYear);
        }

        // Account status filter

        if (status === "active") {
            filter.isActive = true;
        }

        if (status === "inactive") {
            filter.isActive = false;
        }

        // Verification filter

        if (verification === "verified") {
            filter.isVerified = true;
        }

        if (verification === "unverified") {
            filter.isVerified = false;
        }

        // Placement status filter

        if (placementStatus) {
            filter.placementStatus =
                placementStatus;
        }

        // Sorting

        let sortOption = {
            createdAt: -1,
            _id: -1
        };

        if (sort === "oldest") {
            sortOption = {
                createdAt: 1,
                _id: 1
            };
        }

        if (sort === "name") {
            sortOption = {
                name: 1,
                _id: 1
            };
        }

        const [users, totalUsers] =
            await Promise.all([
                userModel.find(filter)
                    .select(USER_FIELDS)
                    .sort(sortOption)
                    .skip(skip)
                    .limit(limit)
                    .lean(),

                userModel.countDocuments(
                    filter
                )
            ]);

        return res.status(200).json({
            success: true,
            users,

            pagination: {
                currentPage: page,
                limit,
                totalUsers,

                totalPages: Math.ceil(
                    totalUsers / limit
                ),

                hasNextPage:
                    page * limit < totalUsers,

                hasPreviousPage: page > 1
            }
        });

    } catch (error) {
        console.error(
            "Admin get users error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve users"
        });
    }
};

// ---------------- GET SINGLE USER ----------------

const getUserDetails = async (req, res) => {
    try {
        const { id } = req.params;

        const user =
            await userModel.findOne({
                _id: id,
                role: "student"
            })
            .select(USER_FIELDS)
            .lean();

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        const [
            experiencesCount,
            commentsCount,
            questionsCount,
            answersCount,
            conversationsCount
        ] = await Promise.all([
            experienceModel.countDocuments({
                author: id
            }),

            commentModel.countDocuments({
                author: id,
                isDeleted: false
            }),

            questionModel.countDocuments({
                author: id
            }),

            answerModel.countDocuments({
                author: id
            }),

            conversationModel.countDocuments({
                participants: id
            })
        ]);

        return res.status(200).json({
            success: true,
            user,

            activity: {
                experiencesCount,
                commentsCount,
                questionsCount,
                answersCount,
                conversationsCount
            }
        });

    } catch (error) {
        console.error(
            "Admin get user details error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve user details"
        });
    }
};

// ---------------- UPDATE ACCOUNT STATUS ----------------

const updateAccountStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { isActive } = req.body;

        const updates = {
            isActive
        };

        // Revoke refresh token when deactivating

        if (!isActive) {
            updates.refreshToken = null;
        }

        const user =
            await userModel.findOneAndUpdate(
                {
                    _id: id,
                    role: "student"
                },

                {
                    $set: updates
                },

                {
                    new: true,
                    runValidators: true
                }
            ).select(USER_FIELDS);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        // Disconnect all active sockets

        if (!isActive) {
            const io = req.app.get("io");

            if (io) {
                const room =
                    `user:${user._id.toString()}`;

                io.to(room).emit(
                    "account:deactivated",
                    {
                        message: "Your account has been deactivated by an administrator"
                    }
                );

                io.in(room).disconnectSockets(true);
            }
        }

        return res.status(200).json({
            success: true,

            message: isActive
                ? "Account activated successfully"
                : "Account deactivated successfully",

            user
        });

    } catch (error) {
        console.error(
            "Update account status error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to update account status"
        });
    }
};

// ---------------- UPDATE VERIFICATION STATUS ----------------

const updateVerificationStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { isVerified } = req.body;

        const user =
            await userModel.findOneAndUpdate(
                {
                    _id: id,
                    role: "student"
                },

                {
                    $set: {
                        isVerified
                    }
                },

                {
                    new: true,
                    runValidators: true
                }
            ).select(USER_FIELDS);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        const io = req.app.get("io");

        if (io) {
            io.to(
                `user:${user._id.toString()}`
            ).emit(
                "account:verification-updated",
                {
                    userId: user._id,
                    isVerified: user.isVerified
                }
            );
        }

        return res.status(200).json({
            success: true,

            message: isVerified
                ? "Student verified successfully"
                : "Student verification removed",

            user
        });

    } catch (error) {
        console.error(
            "Update verification status error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to update verification status"
        });
    }
};

module.exports = {
    getDashboardStats,
    getRegistrationAnalytics,
    getDepartmentStats,
    getAllUsers,
    getUserDetails,
    updateAccountStatus,
    updateVerificationStatus
};