const userModel = require("../models/user.model");

const {
    uploadImage,
    deleteImage
} = require("../services/cloudinary.service");

// ---------------- UPLOAD OR UPDATE AVATAR ----------------

const updateAvatar = async (req, res) => {
    let uploadedImage = null;
    let databaseUpdated = false;

    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Profile picture is required"
            });
        }

        // Upload new image to Cloudinary

        uploadedImage = await uploadImage(
            req.file.buffer,
            "campusbridge/avatars"
        );

        // Update database and retrieve previous avatar

        const previousUser = await userModel.findOneAndUpdate(
            {
                _id: req.user._id,
                isActive: true
            },
            {
                $set: {
                    avatar: uploadedImage.secure_url,
                    avatarPublicId: uploadedImage.public_id
                }
            },
            {
                new: false,
                runValidators: true
            }
        ).select("avatar +avatarPublicId");

        if (!previousUser) {
            await deleteImage(uploadedImage.public_id);

            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        databaseUpdated = true;

        // Delete previous profile picture

        if (previousUser.avatarPublicId) {
            try {
                await deleteImage(previousUser.avatarPublicId);

            } catch (error) {
                console.error(
                    "Old avatar deletion error:",
                    error.message
                );
            }
        }

        return res.status(200).json({
            success: true,
            message: "Profile picture updated successfully",
            avatar: uploadedImage.secure_url
        });

    } catch (error) {
        console.error("Update avatar error:", error.message);

        // Remove uploaded image if database update failed

        if (uploadedImage && !databaseUpdated) {
            try {
                await deleteImage(uploadedImage.public_id);

            } catch (cleanupError) {
                console.error(
                    "Avatar cleanup error:",
                    cleanupError.message
                );
            }
        }

        return res.status(500).json({
            success: false,
            message: "Unable to update profile picture"
        });
    }
};

// ---------------- DELETE AVATAR ----------------

const removeAvatar = async (req, res) => {
    try {
        // Remove avatar information from database

        const previousUser = await userModel.findOneAndUpdate(
            {
                _id: req.user._id,
                isActive: true
            },
            {
                $set: {
                    avatar: "",
                    avatarPublicId: ""
                }
            },
            {
                new: false
            }
        ).select("avatar +avatarPublicId");

        if (!previousUser) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        if (!previousUser.avatar) {
            return res.status(200).json({
                success: true,
                message: "No profile picture to remove",
                avatar: ""
            });
        }

        // Delete image from Cloudinary

        if (previousUser.avatarPublicId) {
            try {
                await deleteImage(previousUser.avatarPublicId);

            } catch (error) {
                console.error(
                    "Avatar deletion error:",
                    error.message
                );
            }
        }

        return res.status(200).json({
            success: true,
            message: "Profile picture removed successfully",
            avatar: ""
        });

    } catch (error) {
        console.error("Remove avatar error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to remove profile picture"
        });
    }
};

module.exports = {
    updateAvatar,
    removeAvatar
};