const reportModel =
    require("../models/report.model");

const {
    getReportTarget,
    getTargetOwner
} = require("../services/report.service");

const PUBLIC_REPORT_FIELDS =
    "targetType targetId reason description " +
    "status reviewedAt createdAt updatedAt";

// ---------------- CREATE REPORT ----------------

const createReport = async (req, res) => {
    try {
        const {
            targetType,
            targetId,
            reason,
            description
        } = req.body;

        const target = await getReportTarget(
            targetType,
            targetId
        );

        if (!target) {
            return res.status(404).json({
                success: false,
                message: "Reported content not found"
            });
        }

        const reportedUser = getTargetOwner(
            targetType,
            target
        );

        // Prevent self-reporting

        if (
            reportedUser.toString() ===
            req.user._id.toString()
        ) {
            return res.status(400).json({
                success: false,
                message: "You cannot report yourself or your own content"
            });
        }

        // Check for existing pending report

        const existingReport =
            await reportModel.exists({
                reporter: req.user._id,
                targetType,
                targetId,
                status: "pending"
            });

        if (existingReport) {
            return res.status(409).json({
                success: false,
                message: "You have already reported this content"
            });
        }

        const report =
            await reportModel.create({
                reporter: req.user._id,
                targetType,
                targetId,
                reportedUser,
                reason,
                description: description || ""
            });

        return res.status(201).json({
            success: true,
            message: "Report submitted successfully",

            report: {
                _id: report._id,
                targetType: report.targetType,
                targetId: report.targetId,
                reason: report.reason,
                description: report.description,
                status: report.status,
                createdAt: report.createdAt
            }
        });

    } catch (error) {
        // Handle concurrent duplicate reports

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "You have already reported this content"
            });
        }

        console.error(
            "Create report error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to submit report"
        });
    }
};

// ---------------- GET MY REPORTS ----------------

const getMyReports = async (req, res) => {
    try {
        const {
            status,
            targetType,
            reason
        } = req.query;

        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;

        const skip = (page - 1) * limit;

        const filter = {
            reporter: req.user._id
        };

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
                    .select(PUBLIC_REPORT_FIELDS)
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
            "Get my reports error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve reports"
        });
    }
};

// ---------------- GET MY REPORT DETAILS ----------------

const getMyReportDetails = async (req, res) => {
    try {
        const { id } = req.params;

        const report =
            await reportModel.findOne({
                _id: id,
                reporter: req.user._id
            })
            .select(PUBLIC_REPORT_FIELDS)
            .lean();

        if (!report) {
            return res.status(404).json({
                success: false,
                message: "Report not found"
            });
        }

        return res.status(200).json({
            success: true,
            report
        });

    } catch (error) {
        console.error(
            "Get report details error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve report details"
        });
    }
};

module.exports = {
    createReport,
    getMyReports,
    getMyReportDetails
};