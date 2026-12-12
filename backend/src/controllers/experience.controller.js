const experienceModel = require("../models/experience.model");
const commentModel = require("../models/comment.model");

const {
    formatExperience,
    formatExperiences
} = require("../utils/experienceResponse");

const {
    deleteImages
} = require("../services/experienceImage.service");

const AUTHOR_FIELDS =
    "name username avatar department graduationYear isVerified";

const ALLOWED_FIELDS = [
    "title",
    "company",
    "jobRole",
    "opportunityType",
    "interviewType",
    "interviewDate",
    "difficulty",
    "result",
    "description",
    "rounds",
    "preparationTips",
    "tags"
];

// ---------------- ESCAPE REGEX ----------------

const escapeRegex = (value) => {
    return value.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
    );
};

// ---------------- EXTRACT EXPERIENCE DATA ----------------

const getExperienceData = (body) => {
    const data = {};

    for (const field of ALLOWED_FIELDS) {
        if (body[field] !== undefined) {
            data[field] = body[field];
        }
    }

    if (data.tags) {
        data.tags = [
            ...new Set(
                data.tags.map(
                    (tag) => tag.trim().toLowerCase()
                )
            )
        ];
    }

    if (data.rounds) {
        data.rounds = data.rounds.map((round) => ({
            roundName: round.roundName,
            description: round.description,
            duration: round.duration || "",
            questions: round.questions || []
        }));
    }

    return data;
};

// ---------------- CREATE EXPERIENCE ----------------

const createExperience = async (req, res) => {
    try {
        const data = getExperienceData(req.body);

        const experience = await experienceModel.create({
            ...data,
            author: req.user._id
        });

        await experience.populate(
            "author",
            AUTHOR_FIELDS
        );

        return res.status(201).json({
            success: true,
            message: "Interview experience created successfully",

            experience: formatExperience(
                experience,
                req.user._id
            )
        });

    } catch (error) {
        console.error(
            "Create experience error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to create interview experience"
        });
    }
};

// ---------------- GET ALL EXPERIENCES ----------------

const getAllExperiences = async (req, res) => {
    try {
        const {
            search,
            company,
            jobRole,
            opportunityType,
            interviewType,
            difficulty,
            result,
            tag,
            sort
        } = req.query;

        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;

        const skip = (page - 1) * limit;

        const filter = {};

        // Search experiences

        if (search) {
            const searchRegex = new RegExp(
                escapeRegex(search),
                "i"
            );

            filter.$or = [
                { title: searchRegex },
                { company: searchRegex },
                { jobRole: searchRegex },
                { description: searchRegex },
                { tags: searchRegex }
            ];
        }

        // Company filter

        if (company) {
            filter.company = new RegExp(
                `^${escapeRegex(company)}$`,
                "i"
            );
        }

        // Job role filter

        if (jobRole) {
            filter.jobRole = new RegExp(
                escapeRegex(jobRole),
                "i"
            );
        }

        // Other filters

        if (opportunityType) {
            filter.opportunityType = opportunityType;
        }

        if (interviewType) {
            filter.interviewType = interviewType;
        }

        if (difficulty) {
            filter.difficulty = difficulty;
        }

        if (result) {
            filter.result = result;
        }

        if (tag) {
            filter.tags = tag.toLowerCase();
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

        if (sort === "popular") {
            sortOption = {
                views: -1,
                createdAt: -1,
                _id: -1
            };
        }

        // Retrieve experiences and count

        const [experiences, totalExperiences] =
            await Promise.all([
                experienceModel.find(filter)
                    .populate("author", AUTHOR_FIELDS)
                    .select("-rounds -preparationTips")
                    .sort(sortOption)
                    .skip(skip)
                    .limit(limit)
                    .lean(),

                experienceModel.countDocuments(filter)
            ]);

        const formattedExperiences =
            await formatExperiences(
                experiences,
                req.user._id
            );

        const results = formattedExperiences.map(
            (experience) => ({
                ...experience,

                description:
                    experience.description.length > 300
                        ? experience.description.slice(0, 300) + "..."
                        : experience.description
            })
        );

        return res.status(200).json({
            success: true,
            experiences: results,

            pagination: {
                currentPage: page,
                limit,
                totalExperiences,
                totalPages: Math.ceil(
                    totalExperiences / limit
                ),
                hasNextPage:
                    page * limit < totalExperiences,
                hasPreviousPage: page > 1
            }
        });

    } catch (error) {
        console.error(
            "Get experiences error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve interview experiences"
        });
    }
};

// ---------------- GET SINGLE EXPERIENCE ----------------

const getExperienceById = async (req, res) => {
    try {
        const { id } = req.params;

        const experience =
            await experienceModel.findByIdAndUpdate(
                id,

                {
                    $inc: {
                        views: 1
                    }
                },

                {
                    new: true,
                    timestamps: false
                }
            ).populate(
                "author",
                AUTHOR_FIELDS
            );

        if (!experience) {
            return res.status(404).json({
                success: false,
                message: "Interview experience not found"
            });
        }

        const commentsCount =
            await commentModel.countDocuments({
                experience: id,
                isDeleted: false
            });

        return res.status(200).json({
            success: true,

            experience: formatExperience(
                experience,
                req.user._id,
                commentsCount
            )
        });

    } catch (error) {
        console.error(
            "Get experience error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve interview experience"
        });
    }
};

// ---------------- GET MY EXPERIENCES ----------------

const getMyExperiences = async (req, res) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;

        const skip = (page - 1) * limit;

        const filter = {
            author: req.user._id
        };

        const [experiences, totalExperiences] =
            await Promise.all([
                experienceModel.find(filter)
                    .populate("author", AUTHOR_FIELDS)
                    .sort({
                        createdAt: -1,
                        _id: -1
                    })
                    .skip(skip)
                    .limit(limit)
                    .lean(),

                experienceModel.countDocuments(filter)
            ]);

        const formattedExperiences =
            await formatExperiences(
                experiences,
                req.user._id
            );

        return res.status(200).json({
            success: true,
            experiences: formattedExperiences,

            pagination: {
                currentPage: page,
                limit,
                totalExperiences,
                totalPages: Math.ceil(
                    totalExperiences / limit
                ),
                hasNextPage:
                    page * limit < totalExperiences,
                hasPreviousPage: page > 1
            }
        });

    } catch (error) {
        console.error(
            "Get my experiences error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve your experiences"
        });
    }
};

// ---------------- UPDATE EXPERIENCE ----------------

const updateExperience = async (req, res) => {
    try {
        const { id } = req.params;

        const updates = getExperienceData(req.body);

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid fields provided for update"
            });
        }

        const experience =
            await experienceModel.findOneAndUpdate(
                {
                    _id: id,
                    author: req.user._id
                },

                {
                    $set: updates
                },

                {
                    new: true,
                    runValidators: true
                }
            ).populate(
                "author",
                AUTHOR_FIELDS
            );

        if (!experience) {
            const existingExperience =
                await experienceModel.exists({
                    _id: id
                });

            if (!existingExperience) {
                return res.status(404).json({
                    success: false,
                    message: "Interview experience not found"
                });
            }

            return res.status(403).json({
                success: false,
                message: "You can only update your own experiences"
            });
        }

        const commentsCount =
            await commentModel.countDocuments({
                experience: id,
                isDeleted: false
            });

        return res.status(200).json({
            success: true,
            message: "Interview experience updated successfully",

            experience: formatExperience(
                experience,
                req.user._id,
                commentsCount
            )
        });

    } catch (error) {
        console.error(
            "Update experience error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to update interview experience"
        });
    }
};

// ---------------- DELETE EXPERIENCE ----------------

const deleteExperience = async (req, res) => {
    try {
        const { id } = req.params;

        const filter = {
            _id: id
        };

        if (req.user.role !== "admin") {
            filter.author = req.user._id;
        }

        const experience =
            await experienceModel.findOneAndDelete(
                filter
            );

        if (!experience) {
            const existingExperience =
                await experienceModel.exists({
                    _id: id
                });

            if (!existingExperience) {
                return res.status(404).json({
                    success: false,
                    message: "Interview experience not found"
                });
            }

            return res.status(403).json({
                success: false,
                message: "You are not authorized to delete this experience"
            });
        }

        // Delete associated comments and Cloudinary images

        const cleanupResults = await Promise.allSettled([
            commentModel.deleteMany({
                experience: id
            }),

            deleteImages(
                experience.attachments || []
            )
        ]);

        const commentsCleanupFailed =
            cleanupResults[0].status === "rejected";

        const imagesCleanupFailed =
            cleanupResults[1].status === "rejected" ||
            (
                cleanupResults[1].status === "fulfilled" &&
                cleanupResults[1].value.length > 0
            );

        if (commentsCleanupFailed) {
            console.error(
                "Comment cleanup error:",
                id,
                cleanupResults[0].reason?.message
            );
        }

        if (imagesCleanupFailed) {
            console.error(
                "Image cleanup incomplete:",
                id
            );
        }

        return res.status(200).json({
            success: true,
            message: "Interview experience deleted successfully",

            cleanupPending:
                commentsCleanupFailed ||
                imagesCleanupFailed
        });

    } catch (error) {
        console.error(
            "Delete experience error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to delete interview experience"
        });
    }
};

module.exports = {
    createExperience,
    getAllExperiences,
    getExperienceById,
    getMyExperiences,
    updateExperience,
    deleteExperience
};