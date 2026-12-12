const experienceModel = require("../models/experience.model");

const {
    uploadImage,
    deleteImages
} = require("../services/experienceImage.service");

const MAX_ATTACHMENTS = 5;

// ---------------- CHECK EXPERIENCE OWNERSHIP ----------------

const checkUploadOwnership = async (req, res, next) => {
    try {
        const { id } = req.params;

        const experience =
            await experienceModel.findById(id)
                .select("author attachments");

        if (!experience) {
            return res.status(404).json({
                success: false,
                message: "Interview experience not found"
            });
        }

        if (!experience.author.equals(req.user._id)) {
            return res.status(403).json({
                success: false,
                message: "You can only upload images to your own experiences"
            });
        }

        if (
            experience.attachments.length >=
            MAX_ATTACHMENTS
        ) {
            return res.status(400).json({
                success: false,
                message: "Maximum 5 attachments are allowed"
            });
        }

        req.experience = experience;

        next();

    } catch (error) {
        console.error(
            "Check upload ownership error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to verify experience ownership"
        });
    }
};

// ---------------- UPLOAD EXPERIENCE ATTACHMENTS ----------------

const uploadAttachments = async (req, res) => {
    const uploadedAttachments = [];

    let savedToDatabase = false;

    try {
        const { id } = req.params;

        const files = req.files;

        const existingCount =
            req.experience.attachments.length;

        const availableSlots =
            MAX_ATTACHMENTS - existingCount;

        if (files.length > availableSlots) {
            return res.status(400).json({
                success: false,

                message:
                    `You can upload only ${availableSlots} more image(s)`,

                availableSlots
            });
        }

        // Upload images to Cloudinary

        for (const file of files) {
            const attachment = await uploadImage(file);

            uploadedAttachments.push(attachment);
        }

        // Save attachments atomically with count validation

        const experience =
            await experienceModel.findOneAndUpdate(
                {
                    _id: id,
                    author: req.user._id,

                    $expr: {
                        $lte: [
                            {
                                $size: {
                                    $ifNull: [
                                        "$attachments",
                                        []
                                    ]
                                }
                            },

                            MAX_ATTACHMENTS -
                                uploadedAttachments.length
                        ]
                    }
                },

                {
                    $push: {
                        attachments: {
                            $each: uploadedAttachments
                        }
                    }
                },

                {
                    new: true,
                    runValidators: true
                }
            ).select("attachments");

        if (!experience) {
            await deleteImages(uploadedAttachments);

            return res.status(409).json({
                success: false,
                message: "Experience was removed or attachment limit was reached"
            });
        }

        savedToDatabase = true;

        return res.status(200).json({
            success: true,
            message: "Images uploaded successfully",
            attachments: experience.attachments,
            attachmentsCount: experience.attachments.length
        });

    } catch (error) {
        // Roll back uploaded images if database save failed

        if (
            !savedToDatabase &&
            uploadedAttachments.length > 0
        ) {
            await deleteImages(uploadedAttachments);
        }

        console.error(
            "Upload attachments error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to upload experience images"
        });
    }
};

// ---------------- DELETE SINGLE ATTACHMENT ----------------

const deleteAttachment = async (req, res) => {
    try {
        const { id, attachmentId } = req.params;

        const experience =
            await experienceModel.findById(id)
                .select("author attachments");

        if (!experience) {
            return res.status(404).json({
                success: false,
                message: "Interview experience not found"
            });
        }

        const isOwner = experience.author.equals(
            req.user._id
        );

        const isAdmin = req.user.role === "admin";

        if (!isOwner && !isAdmin) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to remove this attachment"
            });
        }

        const attachment =
            experience.attachments.id(attachmentId);

        if (!attachment) {
            return res.status(404).json({
                success: false,
                message: "Attachment not found"
            });
        }

        const filter = {
            _id: id,
            "attachments._id": attachmentId
        };

        if (!isAdmin) {
            filter.author = req.user._id;
        }

        // Remove attachment reference from MongoDB

        const updatedExperience =
            await experienceModel.findOneAndUpdate(
                filter,

                {
                    $pull: {
                        attachments: {
                            _id: attachmentId
                        }
                    }
                },

                {
                    new: true
                }
            ).select("attachments");

        if (!updatedExperience) {
            return res.status(404).json({
                success: false,
                message: "Attachment no longer exists"
            });
        }

        // Remove the corresponding Cloudinary image

        const failedPublicIds =
            await deleteImages([attachment]);

        return res.status(200).json({
            success: true,
            message: "Attachment removed successfully",

            cleanupPending:
                failedPublicIds.length > 0,

            attachments:
                updatedExperience.attachments,

            attachmentsCount:
                updatedExperience.attachments.length
        });

    } catch (error) {
        console.error(
            "Delete attachment error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to remove attachment"
        });
    }
};

module.exports = {
    checkUploadOwnership,
    uploadAttachments,
    deleteAttachment
};