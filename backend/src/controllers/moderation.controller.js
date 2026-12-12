const reportModel =
    require("../models/report.model");

const {
    getReportTarget
} = require("../services/report.service");

const USER_FIELDS =
    "name username avatar department " +
    "graduationYear isActive isVerified";

// ---------------- GET MODERATION STATISTICS ----------------

const getModerationStats = async (req, res) => {
    try {
        const [
            totalReports,
            pendingReports,
            resolvedReports,
            dismissedReports,
            reportsByType,
            reportsByReason
        ] = await Promise.all([
            reportModel.countDocuments(),

            reportModel.countDocuments({
                status: "pending"
            }),

            reportModel.countDocuments({
                status: "resolved"
            }),

            reportModel.countDocuments({
                status: "dismissed"
            }),

            reportModel.aggregate([
                {
                    $group: {
                        _id: "$targetType",

                        count: {
                            $sum: 1
                        }
                    }
                },

                {
                    $sort: {
                        count: -1
                    }
                }
            ]),

            reportModel.aggregate([
                {
                    $group: {
                        _id: "$reason",

                        count: {
                            $sum: 1
                        }
                    }
                },

                {
                    $sort: {
                        count: -1
                    }
                }
            ])
        ]);

        return res.status(200).json({
            success: true,

            stats: {
                totalReports,
                pendingReports,
                resolvedReports,
                dismissedReports,
                reportsByType,
                reportsByReason
            }
        });

    } catch (error) {
        console.error(
            "Moderation statistics error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve moderation statistics"
        });
    }
};

// ---------------- GET ALL REPORTS ----------------

const getAllReports = async (req, res) => {
    try {
        const {
            status,
            targetType,
            reason
        } = req.query;

        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 20;

        const skip = (page - 1) * limit;

        const filter = {};

        if (status) {
            filter.status = status;
        }

        if (targetType) {
            filter.targetType = targetType;
        }

        if (reason) {
            filter.reason = reason;
        }

        const [reports, totalReports] =
            await Promise.all([
                reportModel.find(filter)
                    .populate(
                        "reporter",
                        USER_FIELDS
                    )
                    .populate(
                        "reportedUser",
                        USER_FIELDS
                    )
                    .populate(
                        "reviewedBy",
                        "name username"
                    )
                    .select("-__v")
                    .sort({
                        createdAt: -1,
                        _id: -1
                    })
                    .skip(skip)
                    .limit(limit)
                    .lean(),

                reportModel.countDocuments(
                    filter
                )
            ]);

        return res.status(200).json({
            success: true,
            reports,

            pagination: {
                currentPage: page,
                limit,
                totalReports,

                totalPages: Math.ceil(
                    totalReports / limit
                ),

                hasNextPage:
                    page * limit < totalReports,

                hasPreviousPage: page > 1
            }
        });

    } catch (error) {
        console.error(
            "Admin get reports error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve reports"
        });
    }
};

// ---------------- GET REPORT DETAILS ----------------

const getReportDetails = async (req, res) => {
    try {
        const { id } = req.params;

        const report =
            await reportModel.findById(id)
                .populate(
                    "reporter",
                    USER_FIELDS
                )
                .populate(
                    "reportedUser",
                    USER_FIELDS
                )
                .populate(
                    "reviewedBy",
                    "name username"
                )
                .select("-__v")
                .lean();

        if (!report) {
            return res.status(404).json({
                success: false,
                message: "Report not found"
            });
        }

        const [
            target,
            relatedReportsCount,
            pendingReportsCount
        ] = await Promise.all([
            getReportTarget(
                report.targetType,
                report.targetId
            ),

            reportModel.countDocuments({
                targetType: report.targetType,
                targetId: report.targetId
            }),

            reportModel.countDocuments({
                targetType: report.targetType,
                targetId: report.targetId,
                status: "pending"
            })
        ]);

        return res.status(200).json({
            success: true,
            report,
            target,

            targetExists: Boolean(target),

            relatedReportsCount,
            pendingReportsCount
        });

    } catch (error) {
        console.error(
            "Admin report details error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve report details"
        });
    }
};

// ---------------- REVIEW REPORT ----------------

const reviewReport = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            status,
            adminNote
        } = req.body;

        const report =
            await reportModel.findOneAndUpdate(
                {
                    _id: id,
                    status: "pending"
                },

                {
                    $set: {
                        status,
                        adminNote,
                        reviewedBy: req.user._id,
                        reviewedAt: new Date()
                    }
                },

                {
                    new: true,
                    runValidators: true
                }
            )
            .populate(
                "reporter",
                USER_FIELDS
            )
            .populate(
                "reportedUser",
                USER_FIELDS
            )
            .populate(
                "reviewedBy",
                "name username"
            );

        if (!report) {
            const existingReport =
                await reportModel.exists({
                    _id: id
                });

            if (!existingReport) {
                return res.status(404).json({
                    success: false,
                    message: "Report not found"
                });
            }

            return res.status(409).json({
                success: false,
                message: "This report has already been reviewed"
            });
        }

        return res.status(200).json({
            success: true,

            message: status === "resolved"
                ? "Report resolved successfully"
                : "Report dismissed successfully",

            report
        });

    } catch (error) {
        console.error(
            "Review report error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to review report"
        });
    }
};

module.exports = {
    getModerationStats,
    getAllReports,
    getReportDetails,
    reviewReport
};