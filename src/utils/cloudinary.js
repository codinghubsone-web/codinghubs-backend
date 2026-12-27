const fs = require('fs');
const path = require('path');
const { v2: cloudinary } = require('cloudinary');
const config = require('../config/config');
const ApiError = require('./ApiError');

cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
    secure: true,
});

function assertCloudinaryConfigured() {
    const { cloudName, apiKey, apiSecret } = config.cloudinary;
    if (!cloudName || !apiKey || !apiSecret) {
        throw new ApiError(
            500,
            'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.',
        );
    }
}

function deleteLocalFile(filePath) {
    if (!filePath) return;
    fs.unlink(filePath, () => {});
}

function getPublicIdFromUrl(url) {
    if (!url || typeof url !== 'string') return null;
    if (!url.includes('res.cloudinary.com') && !url.includes('cloudinary.com')) return null;

    const uploadMarker = '/upload/';
    const index = url.indexOf(uploadMarker);
    if (index === -1) return null;

    let publicPath = url.slice(index + uploadMarker.length);
    publicPath = publicPath.replace(/^v\d+\//, '');
    publicPath = publicPath.split('?')[0];
    publicPath = publicPath.replace(/\.[^/.]+$/, '');
    return publicPath || null;
}

/**
 * Upload a local temp file to Cloudinary, then delete the local file.
 * @param {string} localFilePath - Absolute path from multer (req.file.path)
 * @param {string} folder - Cloudinary folder, e.g. "coding-hubs/gallery"
 * @returns {Promise<{ url: string, publicId: string }>}
 */
async function uploadToCloudinary(localFilePath, folder = 'coding-hubs') {
    assertCloudinaryConfigured();

    if (!localFilePath) {
        throw new ApiError(400, 'No file provided for Cloudinary upload');
    }

    try {
        const result = await cloudinary.uploader.upload(localFilePath, {
            folder,
            resource_type: 'image',
        });
        return {
            url: result.secure_url,
            publicId: result.public_id,
        };
    } catch (error) {
        throw new ApiError(500, error?.message || 'Failed to upload image to Cloudinary');
    } finally {
        deleteLocalFile(localFilePath);
    }
}

/**
 * Delete an image from Cloudinary when the stored value is a Cloudinary URL.
 */
async function deleteFromCloudinary(imageUrl) {
    const publicId = getPublicIdFromUrl(imageUrl);
    if (!publicId) return false;

    try {
        assertCloudinaryConfigured();
        await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
        return true;
    } catch {
        return false;
    }
}

/**
 * Resolve multer file absolute path (supports diskStorage path or destination+filename).
 */
function resolveMulterPath(file) {
    if (!file) return null;
    if (file.path) return path.resolve(file.path);
    if (file.destination && file.filename) {
        return path.resolve(file.destination, file.filename);
    }
    return null;
}

module.exports = {
    uploadToCloudinary,
    deleteFromCloudinary,
    deleteLocalFile,
    getPublicIdFromUrl,
    resolveMulterPath,
};
