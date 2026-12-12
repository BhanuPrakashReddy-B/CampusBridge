const cloudinary = require("cloudinary").v2;

// ---------------- CLOUDINARY CONFIGURATION ----------------

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

// ---------------- UPLOAD SINGLE IMAGE ----------------

const uploadImage = (file) => {
    return new Promise((resolve, reject) => {
        const uploadStream =
            cloudinary.uploader.upload_stream(
                {
                    folder: "campusbridge/experiences",
                    resource_type: "image",
                    allowed_formats: [
                        "jpg",
                        "jpeg",
                        "png",
                        "webp"
                    ],
                    use_filename: false,
                    unique_filename: true,
                    overwrite: false,
                    timeout: 60000
                },

                (error, result) => {
                    if (error) {
                        return reject(error);
                    }

                    if (!result) {
                        return reject(
                            new Error("Image upload failed")
                        );
                    }

                    return resolve({
                        url: result.secure_url,
                        publicId: result.public_id,
                        originalName: file.originalname,
                        format: result.format,
                        size: result.bytes
                    });
                }
            );

        uploadStream.on("error", reject);

        uploadStream.end(file.buffer);
    });
};

// ---------------- DELETE SINGLE IMAGE ----------------

const deleteImage = async (publicId) => {
    const result = await cloudinary.uploader.destroy(
        publicId,
        {
            resource_type: "image",
            invalidate: true
        }
    );

    if (
        result.result !== "ok" &&
        result.result !== "not found"
    ) {
        throw new Error("Cloudinary image deletion failed");
    }

    return result;
};

// ---------------- DELETE MULTIPLE IMAGES ----------------

const deleteImages = async (attachments) => {
    const results = await Promise.allSettled(
        attachments.map(
            (attachment) =>
                deleteImage(attachment.publicId)
        )
    );

    const failedPublicIds = [];

    results.forEach((result, index) => {
        if (result.status === "rejected") {
            failedPublicIds.push(
                attachments[index].publicId
            );

            console.error(
                "Cloudinary cleanup error:",
                attachments[index].publicId,
                result.reason?.message
            );
        }
    });

    return failedPublicIds;
};

module.exports = {
    uploadImage,
    deleteImage,
    deleteImages
};