const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const { galleryService } = require('../services');
const {
    uploadToCloudinary,
    deleteFromCloudinary,
    deleteLocalFile,
    resolveMulterPath,
} = require('../utils/cloudinary');

function toGallery(item) {
    const data = typeof item.toObject === 'function' ? item.toObject() : item;
    return {
        id: String(data._id || data.id || ''),
        title: data.title || '',
        image: data.image || '',
    };
}

const createGallery = asyncHandler(async (req, res) => {
    if (!req.file) {
        throw new ApiError(400, 'Gallery image is required');
    }

    const localPath = resolveMulterPath(req.file);
    let imageUrl = '';

    try {
        const uploaded = await uploadToCloudinary(localPath, 'coding-hubs/gallery');
        imageUrl = uploaded.url;
        const item = await galleryService.createGallery({
            title: String(req.body.title || '').trim(),
            image: imageUrl,
        });
        res.status(201).json(new ApiResponse(201, { gallery: toGallery(item) }, 'Gallery image added successfully'));
    } catch (error) {
        deleteLocalFile(localPath);
        if (imageUrl) await deleteFromCloudinary(imageUrl);
        throw error;
    }
});

const getAllGallery = asyncHandler(async (req, res) => {
    const { search, page, limit } = req.query;
    const { gallery, pagination } = await galleryService.getAllGallery(
        { search },
        { page: Number(page) || 1, limit: Number(limit) || 50 },
    );
    res.status(200).json(
        new ApiResponse(200, { gallery: gallery.map(toGallery), pagination }, 'Gallery fetched successfully'),
    );
});

const getGalleryById = asyncHandler(async (req, res) => {
    const item = await galleryService.getGalleryById(req.params.id);
    res.status(200).json(new ApiResponse(200, { gallery: toGallery(item) }, 'Gallery image fetched successfully'));
});

const updateGallery = asyncHandler(async (req, res) => {
    const existing = await galleryService.getGalleryById(req.params.id);
    const payload = {
        title: String(req.body.title || '').trim(),
    };

    const localPath = resolveMulterPath(req.file);
    let imageUrl = '';

    try {
        if (req.file) {
            const uploaded = await uploadToCloudinary(localPath, 'coding-hubs/gallery');
            imageUrl = uploaded.url;
            payload.image = imageUrl;
        }

        const item = await galleryService.updateGallery(req.params.id, payload);
        if (payload.image && existing.image && existing.image !== payload.image) {
            await deleteFromCloudinary(existing.image);
        }
        res.status(200).json(new ApiResponse(200, { gallery: toGallery(item) }, 'Gallery image updated successfully'));
    } catch (error) {
        deleteLocalFile(localPath);
        if (imageUrl) await deleteFromCloudinary(imageUrl);
        throw error;
    }
});

const deleteGallery = asyncHandler(async (req, res) => {
    const item = await galleryService.deleteGallery(req.params.id);
    await deleteFromCloudinary(item.image);
    res.status(200).json(new ApiResponse(200, null, 'Gallery image deleted successfully'));
});

module.exports = {
    createGallery,
    getAllGallery,
    getGalleryById,
    updateGallery,
    deleteGallery,
};
