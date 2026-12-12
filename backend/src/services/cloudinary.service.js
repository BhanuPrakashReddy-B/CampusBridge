const cloudinary = require("../config/cloudinary");

// ---------------- UPLOAD IMAGE ----------------

const uploadImage = (fileBuffer, folder) => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder,
                resource_type: "image",
                allowed_formats: ["jpg", "jpeg", "png", "webp"],
                transformation: [
                    {
                        width: 500,
                        height: 500,
                        crop: "fill",
                        gravity: "auto"
                    },
                    {
                        quality: "auto",
                        fetch_format: "auto"
                    }
                ]
            },
            (error, result) => {
                if (error) {
                    return reject(error);
                }

                resolve(result);
            }
        );

        uploadStream.end(fileBuffer);
    });
};

// ---------------- DELETE IMAGE ----------------

const deleteImage = async (publicId) => {
    if (!publicId) {
        return null;
    }

    return await cloudinary.uploader.destroy(publicId, {
        resource_type: "image",
        invalidate: true
    });
};

module.exports = {
    uploadImage,
    deleteImage
};